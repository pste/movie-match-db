// help message when there are no params
if (process.argv.length <= 2) {
    const message = `MIGRATION HELP:
node app -e <env> <command>
EXAMPLES:
node app -e local create helloWorld
node app -e local up (-c 1)
node app -e prod up
node app -e prod down
`
    console.log(message);
}
else {
    require('dotenv').config({ path: ['.env.local', '.env'] });
    const dbMigrate = require('db-migrate');
    process.argv.push('--table', 'migrate_table'); // migrate system table
    //
    var dbmig = dbMigrate.getInstance(false); // isModule= false => params taken from yargs
    // dopo up/down/reset ridisegna schema.svg (vedi schema-diagram.js)
    const defaultOnComplete = require('db-migrate/lib/commands/on-complete');
    dbmig.setCustomCallback((migrator, internals, callback, err, results) => {
        defaultOnComplete(migrator, internals, (closeErr) => {
            if (closeErr) {
                throw closeErr;
            }
            if (internals.argv['dry-run']) {
                return;
            }
            require('./schema-diagram').generate().catch((diagramErr) => {
                console.error(`schema non ridisegnato: ${diagramErr.message}`);
            });
        }, err, results);
    });
    dbmig.run();
}
