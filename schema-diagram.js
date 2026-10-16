// Disegna lo schema attuale del database (tabelle e view) in schema.svg.
//
// Legge tabelle, colonne, chiavi e indici dal catalogo di Postgres (quindi
// dal database vero, non dai file .sql) e li passa a Graphviz (`dot`).
// Si lancia a mano dopo una migration: npm run diagram (ambiente local) o
// npm run diagram -- -e prod

const { execFileSync } = require('child_process');
const path = require('path');
const { Client } = require('pg');

const OUTPUT = path.join(__dirname, 'schema.svg');
const SKIP_TABLES = ['migrate_table']; // tabella di servizio di db-migrate

const COLUMNS_SQL = `
  SELECT c.relname AS table_name,
         c.relkind = 'v' AS is_view,
         a.attname AS column_name,
         format_type(a.atttypid, a.atttypmod) AS data_type,
         a.attnotnull AS not_null
  FROM pg_attribute a
  JOIN pg_class c ON c.oid = a.attrelid
  JOIN pg_namespace n ON n.oid = c.relnamespace
  WHERE n.nspname = 'public' AND c.relkind IN ('r', 'v')
    AND a.attnum > 0 AND NOT a.attisdropped
  ORDER BY c.relname, a.attnum`;

// chiavi primarie ed esterne, con le colonne coinvolte
const CONSTRAINTS_SQL = `
  SELECT c.contype AS type,
         t.relname AS table_name,
         a.attname AS column_name,
         r.relname AS ref_table,
         ra.attname AS ref_column,
         c.confdeltype AS on_delete
  FROM pg_constraint c
  JOIN pg_class t ON t.oid = c.conrelid
  JOIN pg_namespace n ON n.oid = t.relnamespace
  JOIN pg_attribute a ON a.attrelid = c.conrelid AND a.attnum = c.conkey[1]
  LEFT JOIN pg_class r ON r.oid = c.confrelid
  LEFT JOIN pg_attribute ra ON ra.attrelid = c.confrelid AND ra.attnum = c.confkey[1]
  WHERE n.nspname = 'public' AND c.contype IN ('p', 'f')`;

// indici che non sono la chiave primaria: "UNIQUE (imdb_id) WHERE ..."
const INDEXES_SQL = `
  SELECT t.relname AS table_name,
         i.relname AS index_name,
         ix.indisunique AS is_unique,
         regexp_replace(pg_get_indexdef(ix.indexrelid), '^.* USING \\w+ ', '') AS definition
  FROM pg_index ix
  JOIN pg_class i ON i.oid = ix.indexrelid
  JOIN pg_class t ON t.oid = ix.indrelid
  JOIN pg_namespace n ON n.oid = t.relnamespace
  WHERE n.nspname = 'public' AND NOT ix.indisprimary
  ORDER BY t.relname, i.relname`;

// le tabelle da cui legge ogni view
const VIEW_SOURCES_SQL = `
  SELECT DISTINCT v.relname AS view_name, t.relname AS table_name
  FROM pg_rewrite r
  JOIN pg_class v ON v.oid = r.ev_class
  JOIN pg_namespace n ON n.oid = v.relnamespace
  JOIN pg_depend d ON d.objid = r.oid AND d.classid = 'pg_rewrite'::regclass
  JOIN pg_class t ON t.oid = d.refobjid
  WHERE n.nspname = 'public' AND v.relkind = 'v' AND t.oid <> v.oid
  ORDER BY v.relname, t.relname`;

const ON_DELETE = { a: '', r: 'RESTRICT', c: 'CASCADE', n: 'SET NULL', d: 'SET DEFAULT' };

// testo sicuro dentro le label HTML di Graphviz
function escapeHtml(text) {
    return String(text)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;');
}

// tabelle con intestazione scura, view con intestazione verde e "view" davanti
function tableLabel(tableName, isView, columns, keys, indexes) {
    const rows = [];
    const header = isView ? `view ${tableName}` : tableName;
    const color = isView ? '#047857' : '#334155';
    rows.push(`<tr><td colspan="3" bgcolor="${color}"><font color="white"><b>${escapeHtml(header)}</b></font></td></tr>`);

    for (const col of columns) {
        const key = keys[col.column_name] || '';
        const name = (key === 'PK') ? `<b>${escapeHtml(col.column_name)}</b>` : escapeHtml(col.column_name);
        // nelle view Postgres non sa se una colonna puo' essere null: non lo si scrive
        const nullable = !col.not_null && !isView;
        const type = escapeHtml(col.data_type) + (nullable ? ' <font color="#94a3b8">null</font>' : '');
        rows.push(`<tr><td align="left" port="${escapeHtml(col.column_name)}">${name}</td>`
            + `<td align="left">${type}</td>`
            + `<td align="left">${key ? `<font color="#b45309">${key}</font>` : ' '}</td></tr>`);
    }

    for (const idx of indexes) {
        const kind = idx.is_unique ? 'UNIQUE ' : 'INDEX ';
        rows.push(`<tr><td colspan="3" align="left" bgcolor="#f1f5f9">`
            + `<font point-size="10" color="#475569">${kind}${escapeHtml(idx.definition)}</font></td></tr>`);
    }

    return `<<table border="0" cellborder="1" cellspacing="0" cellpadding="4">${rows.join('')}</table>>`;
}

function buildDot(columns, constraints, indexes, viewSources) {
    const tables = [...new Set(columns.map((c) => c.table_name))]
        .filter((t) => !SKIP_TABLES.includes(t));

    const lines = [
        'digraph schema {',
        '  rankdir=LR;',
        '  graph [fontname="Helvetica", fontsize=11, nodesep=0.6, ranksep=1.2];',
        '  node [shape=plaintext, fontname="Helvetica", fontsize=11];',
        '  edge [fontname="Helvetica", fontsize=9, color="#64748b", fontcolor="#64748b", arrowhead=crow, arrowtail=none, dir=both];',
    ];

    for (const table of tables) {
        const keys = {};
        for (const c of constraints.filter((k) => k.table_name === table)) {
            keys[c.column_name] = (c.type === 'p') ? 'PK' : 'FK';
        }
        const tableColumns = columns.filter((c) => c.table_name === table);
        const tableIndexes = indexes.filter((i) => i.table_name === table);
        const isView = tableColumns[0].is_view;
        lines.push(`  "${table}" [label=${tableLabel(table, isView, tableColumns, keys, tableIndexes)}];`);
    }

    // freccia dalla tabella referenziata a quella che la referenzia (uno a molti)
    for (const fk of constraints.filter((c) => c.type === 'f')) {
        if (SKIP_TABLES.includes(fk.table_name)) {
            continue;
        }
        const label = ON_DELETE[fk.on_delete] ? `ON DELETE ${ON_DELETE[fk.on_delete]}` : '';
        lines.push(`  "${fk.ref_table}":"${fk.ref_column}" -> "${fk.table_name}":"${fk.column_name}" [label="${label}"];`);
    }

    // freccia tratteggiata dalla tabella alla view che la legge
    for (const src of viewSources) {
        lines.push(`  "${src.table_name}" -> "${src.view_name}" [style=dashed, color="#047857", arrowhead=normal];`);
    }

    lines.push('}');
    return lines.join('\n');
}

// settings: la connessione di database.json gia' risolta da db-migrate
// (config.getCurrent().settings), cosi' i nomi delle variabili d'ambiente
// stanno solo in database.json
async function generate(settings) {
    const client = new Client({
        host: settings.host,
        port: settings.port,
        database: settings.database,
        user: settings.user,
        password: settings.password,
    });
    await client.connect();
    try {
        const columns = (await client.query(COLUMNS_SQL)).rows;
        const constraints = (await client.query(CONSTRAINTS_SQL)).rows;
        const indexes = (await client.query(INDEXES_SQL)).rows;
        const viewSources = (await client.query(VIEW_SOURCES_SQL)).rows;
        const dot = buildDot(columns, constraints, indexes, viewSources);
        execFileSync('dot', ['-Tsvg', '-o', OUTPUT], { input: dot, stdio: 'pipe' });
        console.log(`schema disegnato in ${path.relative(process.cwd(), OUTPUT)}`);
    }
    finally {
        await client.end();
    }
}

module.exports = { generate };

// lanciato a mano: -e <ambiente> come per app.js, local se manca
if (require.main === module) {
    require('dotenv').config({ path: ['.env.local', '.env'] });
    const envIndex = process.argv.indexOf('-e');
    const env = (envIndex > 0) ? process.argv[envIndex + 1] : 'local';
    const dbmig = require('db-migrate').getInstance(true, { env: env });
    generate(dbmig.config.getCurrent().settings).catch((err) => {
        console.error(err.message);
        process.exitCode = 1;
    });
}
