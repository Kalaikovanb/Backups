const cds = require("@sap/cds")
module.exports = {

    // PostgreSQL Create Function
    async sqlCreate(entity, data) {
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
            console.error('HANA/PostgreSQL Create Error:', err);
            throw err;
        }
    },
    async sqlRead(entity, req) {
        const db = cds.transaction(req);
        const { SELECT } = cds.ql;



        function buildWhere(whereClause) {
            if (!whereClause || !whereClause.length) return null;

            const conditions = [];

            // Recursive function to process xpr arrays
            const processClause = (clauseArr) => {
                const localConds = [];
                for (let i = 0; i < clauseArr.length; i++) {
                    const clause = clauseArr[i];

                    // Handle nested xpr
                    if (clause.xpr) {
                        const nested = processClause(clause.xpr);
                        if (nested) localConds.push(`(${nested})`);
                        continue;
                    }

                    const field = clause.ref?.[0] || clause.args?.[0]?.ref?.[0];
                    const value = clause.ref ? clauseArr[i + 2]?.val : clause.args?.[1]?.val;
                    const operator = clause.func || (clause.ref ? clauseArr[i + 1] : null);

                    if (!field || value === undefined) continue;

                    let sqlCond = '';
                    switch ((operator || "").toLowerCase()) {
                        case "=":
                            if (clauseArr[i - 1] && clauseArr[i - 1] === 'not') {
                                sqlCond = `${field} <> '${value}'`; break;
                            }
                            sqlCond = `${field} = '${value}'`; break;
                        case "<>": case "!=":
                            if (clauseArr[i - 1] && clauseArr[i - 1] === 'not') {
                                sqlCond = `${field} <> '${value}'`; break;
                                break
                            }
                            sqlCond = `${field} <> '${value}'`; break;
                        case ">":
                            if (clauseArr[i - 1] && clauseArr[i - 1] === 'not') {
                                sqlCond = `${field} <= '${value}'`; break;
                                break
                            }
                            sqlCond = `${field} > '${value}'`; break;
                        case "<":
                            if (clauseArr[i - 1] && clauseArr[i - 1] === 'not') {
                                sqlCond = `${field} >= '${value}'`; break;
                                break
                            }
                            sqlCond = `${field} < '${value}'`; break;
                        case ">=":
                            if (clauseArr[i - 1] && clauseArr[i - 1] === 'not') {
                                sqlCond = `${field} < '${value}'`; break;
                                break
                            }
                            sqlCond = `${field} >= '${value}'`; break;
                        case "<=":
                            if (clauseArr[i - 1] && clauseArr[i - 1] === 'not') {
                                sqlCond = `${field} > '${value}'`; break;
                                break
                            }
                            sqlCond = `${field} <= '${value}'`; break;
                        case "contains":
                            if (clauseArr[i - 1] && clauseArr[i - 1] === 'not') {
                                sqlCond = `${field} NOT LIKE '%${value}%'`;
                                break
                            }
                            sqlCond = `${field} LIKE '%${value}%'`; break;
                        case "doesnotcontain": sqlCond = `${field} NOT LIKE '%${value}%'`; break;
                        case "startswith":
                            if (clauseArr[i - 1] && clauseArr[i - 1] === 'not') {
                                sqlCond = `${field} NOT LIKE '${value}%'`;
                                break
                            }
                            sqlCond = `${field} LIKE '${value}%'`; break;
                        case "endswith":
                            if (clauseArr[i - 1] && clauseArr[i - 1] === 'not') {
                                sqlCond = `${field} NOT LIKE '%${value}'`;
                                break
                            }
                            sqlCond = `${field} LIKE '%${value}'`; break;
                        case "empty":
                            if (clauseArr[i - 1] && clauseArr[i - 1] === 'not') {
                                sqlCond = `(${field} IS NOT NULL AND ${field} <> '')`;
                                break
                            }
                            sqlCond = `(${field} IS NULL OR ${field} = '')`; break;
                        case "notempty": sqlCond = `(${field} IS NOT NULL AND ${field} <> '')`; break;
                        case "between":
                            if (clauseArr[i - 1] && clauseArr[i - 1] === 'not') {
                                if (Array.isArray(value) && value.length === 2) {
                                    sqlCond = `${field} NOT BETWEEN '${value[0]}' AND '${value[1]}'`;
                                    break
                                }
                            }
                            if (Array.isArray(value) && value.length === 2) {
                                sqlCond = `${field} BETWEEN '${value[0]}' AND '${value[1]}'`;
                            }
                            break;
                        case "notbetween":
                            if (Array.isArray(value) && value.length === 2) {
                                sqlCond = `${field} NOT BETWEEN '${value[0]}' AND '${value[1]}'`;
                            }
                            break;
                        case "exclude":
                            if (Array.isArray(value) && value.length > 0) {
                                const vals = value.map(v => `'${v}'`).join(',');
                                sqlCond = `${field} NOT IN (${vals})`;
                            }
                            break;
                        case "or":  // Logical operators
                        case "and":
                            // skip here, handled after
                            break;
                    }

                    if (sqlCond) localConds.push(sqlCond);

                    // Skip consumed items for ref/val pairs
                    if (clause.ref) i += 2;
                    else if (clause.args && clause.func) i += 2;
                }

                // Combine conditions with OR/AND in the current array
                let combined = localConds.join(' OR '); // Default to OR, you can tweak if needed
                return combined;
            };

            const finalWhere = processClause(whereClause);
            return finalWhere ? `(${finalWhere})` : null;
        }



        // ------------------------------
        // Build SELECT query
        // ------------------------------
        const columns = req.query.SELECT?.columns?.map(c => c.ref[0]) || ['*'];
        // const whereObj = buildWhere(req.query.SELECT?.where || []);

        let whereObj = buildWhere(req.query.SELECT?.where);
        let query = SELECT.from(entity).columns(columns);

        if (req.query?.SELECT.search) {
            let searchTerm = "";
            try {
                searchTerm = JSON.parse(req._queryOptions.$search);
            } catch {
                searchTerm = req.query?.SELECT.search[0]?.val || "";
            }

            const columns = req.query.SELECT?.columns || [];
            const searchableFields = columns.map(c => c?.ref?.[0]).filter(Boolean);

            if (searchableFields.length && searchTerm) {
                const searchConditions = searchableFields.map(f => `${f} LIKE '%${searchTerm}%'`);
                const searchSql = "(" + searchConditions.join(" OR ") + ")";

                // Combine with existing whereObj
                if (whereObj) {
                    if (Array.isArray(whereObj)) {
                        // Combine multiple conditions dynamically with AND
                        whereObj.push(searchSql);
                    } else {
                        whereObj = [`(${whereObj})`, searchSql];
                    }
                } else {
                    whereObj = [searchSql];
                }
            }
        }

        // 1️⃣ Handle dynamic req.params[0]
        if (req.params?.[0] && Object.keys(req.params[0]).length) {
            const paramConditions = Object.entries(req.params[0]).map(([key, value]) => {
                if (value === null) return `${key} IS NULL`;
                else if (value === "") return `(${key} IS NULL OR ${key} = '')`;
                else return `${key} = '${value}'`;
            });

            // Combine with existing whereObj
            if (whereObj) {
                if (Array.isArray(whereObj)) {
                    whereObj.push(...paramConditions); // AND combine
                } else {
                    whereObj = [whereObj, ...paramConditions];
                }
            } else {
                whereObj = paramConditions;
            }
        }


        // Apply to query
        if (whereObj) {
            if (Array.isArray(whereObj)) {
                query = query.where(whereObj.join(' AND '));
            } else {
                query = query.where(whereObj);
            }
        }


        // ------------------------------
        // $orderby
        // ------------------------------
        if (req.query.SELECT?.orderBy?.length) {
            req.query.SELECT.orderBy.forEach(o => {
                const field = o.ref?.[0];
                if (field) query = query.orderBy({ ref: [field], sort: o.sort?.toLowerCase() === 'desc' ? 'desc' : 'asc' });
            });
        }

        // ------------------------------
        // $top/$skip
        // ------------------------------
        if (req.query.SELECT?.limit?.rows?.val) query = query.limit(parseInt(req.query.SELECT.limit.rows.val));
        if (req.query.SELECT?.limit?.offset?.val) query = query.offset(parseInt(req.query.SELECT.limit.offset.val));

        if (req.query?.SELECT.search) {
            let searchTerm = "";
            try {
                searchTerm = JSON.parse(req._queryOptions.$search);
            } catch {
                searchTerm = req.query?.SELECT.search[0]?.val || "";
            }

            const columns = req.query.SELECT?.columns || [];
            const searchableFields = columns.map(c => c?.ref?.[0]).filter(Boolean);

            if (searchableFields.length) {
                const searchConditions = searchableFields.map(f => {
                    return `${f} LIKE '%${searchTerm}%'`; // SQL LIKE
                });

                const searchSql = "(" + searchConditions.join(" OR ") + ")";

                // Append to existing WHERE conditions
                if (whereObj) {
                    whereObj = `(${whereObj}) AND ${searchSql}`;
                } else {
                    whereObj = searchSql;
                }
            }
        }

        // ------------------------------
        // Execute query
        // ------------------------------
        try {
            const result = await db.run(query);

            // $count support
            if (req.query.SELECT?.count) {
                let countQuery = SELECT.from(entity).columns(['count(*) as count']);
                if (whereObj) {
                    if (Array.isArray(whereObj)) {
                        countQuery.where(whereObj.join(' AND ')); // or join with OR dynamically
                    } else {
                        countQuery.where(whereObj);
                    }
                }
                const countResult = await db.run(countQuery);
                result['$count'] = countResult[0].COUNT ?? countResult[0].count;

            }

            return result;
        } catch (err) {
            console.error('SQL Read Error:', err);
            throw err;
        }
    },


    async sqlUpdate(entity, data = {}, filters = {}) {
        if (!entity) throw new Error('Entity name is required');
        if (!Object.keys(data).length) throw new Error('No data provided for update');
        if (!Object.keys(filters).length) throw new Error('No filters provided for WHERE clause');

        // Build SET clause dynamically
        const setClause = Object.entries(data)
            .map(([key, value]) => {
                if (value === null || value === undefined) return `"${key}" = NULL`;

                // If it's a Date, format as ISO string
                if (value instanceof Date) value = value.toISOString();

                // Escape single quotes in strings
                if (typeof value === 'string') value = value.replace(/'/g, "''");

                // Wrap string values in single quotes, numbers/booleans as is
                return `"${key}" = ${typeof value === 'string' ? `'${value}'` : value}`;
            })
            .join(', ');

        // Build WHERE clause dynamically
        const whereClause = Object.entries(filters)
            .map(([key, value]) => {
                if (value === null || value === undefined) return `"${key}" IS NULL`;
                if (typeof value === 'string') value = value.replace(/'/g, "''");
                return `"${key}" = ${typeof value === 'string' ? `'${value}'` : value}`;
            })
            .join(' AND ');

        const updateQuery = `UPDATE "${entity}" SET ${setClause} WHERE ${whereClause}`;
        console.log('Generated SQL:', updateQuery); // check it

        try {
            const result = await cds.run(updateQuery);
            return result;
        } catch (err) {
            console.error('PostgreSQL Update Error:', err);
            throw err;
        }
    },

    // PostgreSQL Delete Function
    async sqlDelete(entity, filters = {}) {
        if (!entity) throw new Error('Entity name is required');
        if (!Object.keys(filters).length) throw new Error('No filters provided for WHERE clause');

        // Build WHERE clause dynamically
        const whereClause = Object.entries(filters)
            .map(([key, value]) => {
                if (value === null || value === undefined) return `"${key}" IS NULL`;
                if (value instanceof Date) value = value.toISOString();
                if (typeof value === 'string') value = value.replace(/'/g, "''"); // escape quotes
                return `"${key}" = ${typeof value === 'string' ? `'${value}'` : value}`;
            })
            .join(' AND ');

        const deleteQuery = `DELETE FROM "${entity}" WHERE ${whereClause}`;
        console.log('Generated SQL DELETE:', deleteQuery); // Optional debug

        try {
            const result = await cds.run(deleteQuery);
            return result;
        } catch (err) {
            console.error('HANA/PostgreSQL DELETE Error:', err);
            throw err;
        }
    }

};