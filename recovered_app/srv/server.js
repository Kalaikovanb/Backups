const cds = require('@sap/cds');
const cors = require('cors');
const cov2ap = require('@sap/cds-odata-v2-adapter-proxy');

cds.on('bootstrap', app => {
  app.use(cors());
  app.use(cov2ap()); // Apply OData V2 adapter proxy
});

module.exports = cds.server;
