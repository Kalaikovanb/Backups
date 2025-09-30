module.exports = {

   
    async hanaCreate(entity, data) {
        try {
            const columns = Object.keys(data).map(key => `"${key}"`).join(', ');
            const values = Object.values(data)
                .map(val => {
                    if (val === null || val === undefined) return 'NULL';
                    if (typeof val === 'number') return val;
                    if (val instanceof Date) return `'${val.toISOString()}'`;
                    return `'${val.toString().replace(/'/g, "''")}'`; // escape single quotes
                })
                .join(', ');

            const insertQuery = `INSERT INTO "${entity}" (${columns}) VALUES (${values})`;
            console.log('Insert Query:', insertQuery); // for debugging

            const result = await cds.run(insertQuery);
            return result;
        } catch (err) {
            console.error('HANA Create Error:', err);
            throw err;
        }
    },


    // HANA Read Function
    async hanaRead(entity, filters) {
        const selectQuery = `SELECT * FROM ${entity}`;
        try {
            const result = await cds.run(selectQuery);  // Using CAP's built-in query execution for HANA
            return result;
        } catch (err) {
            console.error('HANA Read Error:', err);
            throw err;
        }
    },



    // HANA Update Function
    async hanaUpdate(entity, data, filters) {
        if (!data || !filters || filters.length === 0) {
            throw new Error('Data and filters are required for update');
        }

        // Build SET clause
        const setClause = Object.keys(data)
            .map(key => `"${key}" = ${cds.ql.val(data[key])}`)
            .join(', ');

        // Build WHERE clause
        const whereClause = filters
            .map(f => `"${f.ref[0]}" = ${cds.ql.val(f.val)}`)
            .join(' AND ');

        const updateQuery = `UPDATE "${entity}" SET ${setClause} WHERE ${whereClause}`;
        console.log(updateQuery);
        

        try {
            const result = await cds.run(updateQuery);
            return result;  // Number of affected rows
        } catch (err) {
            console.error('HANA Update Error:', err);
            throw err;
        }
    },





    // HANA Delete Function
    async hanaDelete(entity, filters) {
        const deleteQuery = `DELETE FROM ${entity} WHERE ${Object.keys(filters).map((key) => `${key} = ${cds.ql.val(filters[key])}`).join(' AND ')}`;
        try {
            const result = await cds.run(deleteQuery);  // Using CAP's built-in query execution for HANA
            return result;
        } catch (err) {
            console.error('HANA Delete Error:', err);
            throw err;
        }
    }
};