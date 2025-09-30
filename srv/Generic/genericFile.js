
const sqlHelper = require('../Generic/sqlHelper');
const mongoHelper = require('../Generic/mongoHelper')
const hanaHelper = require("../Generic/hanaHelper");
const pkg = "mongo";

module.exports = {
    // Create Function - Handles MongoDB, HANA, PostgreSQL
    async create(entity, data) {
        try {
            if (pkg.useDb === 'mongo') {
                return mongoHelper.mongoCreate(entity, data);
            } else if ( pkg.useDb === 'postgresql') {
                return sqlHelper.sqlCreate(entity, data);
            }  else if (pkg.useDb === 'hana') {
                return sqlHelper.sqlCreate(`MASTERTABLE_${entity}`, data);
            } else {
                throw new Error('Unsupported database type');
            }
        } catch (err) {
            console.error('Error in create operation:', err);
            throw err;
        }
    },
   

    // Read Function - Handles MongoDB, HANA, PostgreSQL
    async read(entity, req) {
        try {
            if (pkg === 'mongo') { 
                console.log("evev");
                               
                return mongoHelper.mongoRead(entity, req);
            } else if (pkg === 'postgresql') {
                return sqlHelper.sqlRead(entity, req);
            }  else if (pkg === 'hana' ) {
                return sqlHelper.sqlRead(`MASTERTABLE_${entity}`, req);
            } else {
                throw new Error('Unsupported database type');
            }
        } catch (err) {
            console.error('Error in read operation:', err);
            throw err;
        }
    },

   


    // Update Function - Handles MongoDB, HANA, PostgreSQL
    async update(entity, data, params) {
        try {
            if (pkg.useDb === 'mongo') {
                return mongoHelper.mongoUpdate(entity, data, params);
            } else if ( pkg.useDb === 'postgresql') {
                return sqlHelper.sqlUpdate(entity, data, params);
            }else if (pkg.useDb === 'hana') {
                return sqlHelper.sqlUpdate(`MASTERTABLE_${entity}`, data, params);
            } else {
                throw new Error('Unsupported database type');
            }
        } catch (err) {
            console.error('Error in update operation:', err);
            throw err;
        }
    },

    

    // Delete Function - Handles MongoDB, HANA, PostgreSQL
    async delete(entity, filters) {
        try {
            if (pkg.useDb === 'mongo') {
                return mongoHelper.mongoDelete(entity, filters);
            } else if (pkg.useDb === 'postgresql') {
                return sqlHelper.sqlDelete(entity, filters);
            } else if (pkg.useDb === 'hana' ) {
                return sqlHelper.sqlDelete(`MASTERTABLE_${entity}`, filters);
            } else {
                throw new Error('Unsupported database type');
            }
        } catch (err) {
            console.error('Error in delete operation:', err);
            throw err;
        }
    },

   
};
