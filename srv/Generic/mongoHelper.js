const { query } = require("@sap/cds/lib/env/defaults");
const { getConnection } = require("../Library/DBConn");


async function buildAggregationPipeline(entity, mongoFilter, expandFields) {
  const { database } = await getConnection();
  const collection = database.collection(entity);

  const pipeline = [];
  if (Object.keys(mongoFilter).length) pipeline.push({ $match: mongoFilter });

  // dynamically add $lookup for each expanded field
  for (const e of expandFields) {
    const localField = e.field + "ID"; // assuming foreign key naming convention
    const foreignCollection = e.field; // or map entity name dynamically
    const foreignField = "_id"; // assuming _id as primary key

    pipeline.push({
      $lookup: {
        from: foreignCollection,
        localField,
        foreignField,
        as: e.field,
      },
    });

    // Unwind the array if you want single object instead of array
    pipeline.push({
      $unwind: { path: `$${e.field}`, preserveNullAndEmptyArrays: true },
    });

    // Recursive lookup for nested expands
    if (e.expand?.length) {
      const nestedPipeline = await buildAggregationPipeline(
        foreignCollection,
        {},
        e.expand
      );
      pipeline.push(...nestedPipeline.slice(1)); // skip initial $match for nested
    }
  }

  return pipeline;
}

module.exports = {
  // MongoDB Create Function
  async mongoCreate(entity, data) {
    const { database } = await getConnection();
    const collection = database.collection(entity);
    try {
      const result = await collection.insertOne(data);
      return { _id: result.insertedId, ...data };
    } catch (err) {
      console.error("MongoDB Create Error:", err);
      throw err;
    }
  },
  // MongoDB Read Function
  async mongoRead(entity, req) {
    const { database } = await getConnection();
    const collection = database.collection(entity);

    function flattenXpr(expr) {
      return expr.reduce((acc, tok) => {
        if (tok.xpr) {
          acc.push(...flattenXpr(tok.xpr));
        } else {
          acc.push(tok);
        }
        return acc;
      }, []);
    }

    // ------------------------------
    // Recursive function to parse "where" array
    // ------------------------------
    // async function buildMongoFilter(where) {
    //   let query = {};
    //   const whereClause = req.query.SELECT.where;
    //   console.log(whereClause);

    //   for (let i = 0; i < whereClause.length; i++) {
    //     const clause = whereClause[i];

    //     if (clause.xpr) {
    //       const parts = flattenXpr(clause.xpr);
    //       for (let i = 0; i < parts.length; i += 4) {
    //         const left = parts[i];
    //         const op = parts[i + 1];
    //         const right = parts[i + 2];
    //         if (left.ref && op === "=" && right.val != null) {
    //           query.$or = query.$or || [];
    //           const field = left.ref[0];
    //           query.$or.push({ [field]: right.val });
    //         }
    //         if (left.ref && op === "<" && right.val != null) {
    //           query.$or = query.$or || [];
    //           const field = left.ref[0];
    //           query.$or.push({ [field]: { $lt: right.val } }); // Use $lt for "less than"
    //         } else if (left.ref && op === ">" && right.val != null) {
    //           query.$or = query.$or || [];
    //           const field = left.ref[0];
    //           query.$or.push({ [field]: { $gt: right.val } }); // Use $gt for "greater than"
    //         } else if (left.ref && op === "<=" && right.val != null) {
    //           query.$or = query.$or || [];
    //           const field = left.ref[0];
    //           query.$or.push({ [field]: { $lte: right.val } }); // Less than or equal
    //         } else if (left.ref && op === ">=" && right.val != null) {
    //           query.$or = query.$or || [];
    //           const field = left.ref[0];
    //           query.$or.push({ [field]: { $gte: right.val } }); // Greater than or equal
    //         } else if (left.ref && op === "<>" && right.val != null) {
    //           query.$or = query.$or || [];
    //           const field = left.ref[0];
    //           query.$or.push({ [field]: { $ne: right.val } }); // Not equal
    //         }
    //       }
    //     } else if (clause.ref) {
    //       const field = clause.ref[0];
    //       const operator = whereClause[i + 1];
    //       const value = whereClause[i + 2].val;
    //       if (operator === "=") {
    //         query[field] = value; // Equal to
    //       } else if (operator === "<>") {
    //         query[field] = { $ne: value }; // Not equal to
    //       } else if (operator === "<") {
    //         query[field] = { $lt: value }; // Less than
    //       } else if (operator === "<=") {
    //         query[field] = { $lte: value }; // Less than or equal to
    //       } else if (operator === ">") {
    //         query[field] = { $gt: value }; // Greater than
    //       } else if (operator === ">=") {
    //         query[field] = { $gte: value }; // Greater than or equal to
    //       } else if (operator === "!=") {
    //         query.$and = query.$and || [];
    //         query.$and.push({ [field]: { $ne: value } }); // Greater than or equal to
    //       } else if (operator.toLowerCase() === "contains") {
    //         query[field] = { $regex: value, $options: "i" }; // Contains (case-insensitive)
    //       } else if (operator.toLowerCase() === "doesnotcontain") {
    //         query[field] = { $not: { $regex: value, $options: "i" } }; // Does not contain
    //       } else if (operator.toLowerCase() === "startswith") {
    //         query[field] = { $regex: "^" + value, $options: "i" }; // Starts with
    //       } else if (operator.toLowerCase() === "doesnotstartwith") {
    //         query[field] = { $not: { $regex: "^" + value, $options: "i" } }; // Does not start with
    //       } else if (operator.toLowerCase() === "endswith") {
    //         query[field] = { $regex: value + "$", $options: "i" }; // Ends with
    //       } else if (operator.toLowerCase() === "doesnotendwith") {
    //         query[field] = { $not: { $regex: value + "$", $options: "i" } }; // Does not end with
    //       } else if (operator.toLowerCase() === "empty") {
    //         query[field] = { $in: [null, ""] }; // Empty
    //       } else if (operator.toLowerCase() === "notempty") {
    //         query[field] = { $nin: [null, ""] }; // Not empty
    //       } else if (operator.toLowerCase() === "between") {
    //         if (Array.isArray(value) && value.length === 2) {
    //           query[field] = { $gte: value[0], $lte: value[1] }; // Between
    //         }
    //       } else if (operator.toLowerCase() === "notbetween") {
    //         if (Array.isArray(value) && value.length === 2) {
    //           query[field] = { $not: { $gte: value[0], $lte: value[1] } }; // Not between
    //         }
    //       } else if (operator.toLowerCase() === "exclude") {
    //         if (Array.isArray(value)) query[field] = { $nin: value }; // Exclude list
    //       }

    //       i += 2;
    //     } else if (clause.args && clause.func) {
    //       const field = clause.args[0]?.ref?.[0]; // The field name
    //       const value = clause.args[1]?.val; // The value to compare

    //       if (!field) return; // skip if field is undefined

    //       switch (clause.func.toLowerCase()) {
    //         case "contains":
    //           if (whereClause[i - 1] && whereClause[i - 1] === "not") {
    //             query[field] = { $not: { $regex: value, $options: "i" } };
    //             break;
    //           }
    //           query[field] = { $regex: value, $options: "i" };
    //           break;
    //         case "doesnotcontain":
    //           query[field] = { $not: { $regex: value, $options: "i" } };
    //           break;
    //         case "startswith":
    //           if (whereClause[i - 1] && whereClause[i - 1] === "not") {
    //             query[field] = { $not: { $regex: "^" + value, $options: "i" } };
    //             break;
    //           }
    //           query[field] = { $regex: "^" + value, $options: "i" };
    //           break;
    //         case "doesnotstartwith":
    //           query[field] = { $not: { $regex: "^" + value, $options: "i" } };
    //           break;
    //         case "endswith":
    //           if (whereClause[i - 1] && whereClause[i - 1] === "not") {
    //             query[field] = { $not: { $regex: value + "$", $options: "i" } };
    //             break;
    //           }
    //           query[field] = { $regex: value + "$", $options: "i" };
    //           break;
    //         case "doesnotendwith":
    //           query[field] = { $not: { $regex: value + "$", $options: "i" } };
    //           break;
    //         case "eq":
    //         case "=":
    //           query[field] = value;
    //           break;
    //         case "ne":
    //         case "notequalto":
    //           query[field] = { $ne: value };
    //           break;
    //         case "lt":
    //         case "notgreaterthan":
    //         case "notgte": // optional synonym
    //           query[field] = { $lt: value };
    //           break;
    //         case "le":
    //         case "notgreaterthanorequalto":
    //           query[field] = { $lte: value };
    //           break;
    //         case "gt":
    //         case "notlessthan":
    //           query[field] = { $gt: value };
    //           break;
    //         case "ge":
    //         case "notlessthanorequalto":
    //           query[field] = { $gte: value };
    //           break;
    //         case "empty":
    //           query[field] = { $in: [null, ""] };
    //           break;
    //         case "notempty":
    //           query[field] = { $nin: [null, ""] };
    //           break;
    //         case "between":
    //           if (Array.isArray(value) && value.length === 2) {
    //             query[field] = { $gte: value[0], $lte: value[1] };
    //           }
    //           break;
    //         case "notbetween":
    //           if (Array.isArray(value) && value.length === 2) {
    //             query[field] = { $not: { $gte: value[0], $lte: value[1] } };
    //           }
    //           break;
    //         case "exclude":
    //           if (Array.isArray(value)) query[field] = { $nin: value };
    //           break;
    //         default:
    //           query[field] = value; // fallback exact match
    //       }
    //     }
    //   }
    //   return query;
    // }

    async function buildMongoFilter(where) {
      let query = {};
      const whereClause = req.query.SELECT.where;
      console.log("Where clause:", whereClause);

      for (let i = 0; i < whereClause.length; i++) {
        const clause = whereClause[i];

        if (clause.xpr) {
          const parts = flattenXpr(clause.xpr);
          for (let j = 0; j < parts.length; j += 4) {
            const left = parts[j];
            const op = parts[j + 1];
            const right = parts[j + 2];
            if (!left.ref || right.val == null) continue;

            const field = left.ref[0];
            query.$or = query.$or || [];

            switch (op) {
              case "=":
                query.$or.push({ [field]: right.val });
                break;
              case "<":
                query.$or.push({ [field]: { $lt: right.val } });
                break;
              case ">":
                query.$or.push({ [field]: { $gt: right.val } });
                break;
              case "<=":
                query.$or.push({ [field]: { $lte: right.val } });
                break;
              case ">=":
                query.$or.push({ [field]: { $gte: right.val } });
                break;
              case "<>":
                query.$or.push({ [field]: { $ne: right.val } });
                break;
            }
          }
        } else if (clause.ref) {
          const field = clause.ref[0];
          const operator = whereClause[i + 1];
          const value = whereClause[i + 2]?.val;
          if (!field || value == null) continue;

          // query.$and = query.$and || [];


          query.$or = query.$or || [];
          switch (operator.toLowerCase()) {
            case "=":
              query.$or.push({ [field]: value });
              break;
            case "<>":
            case "!=":
              query.$or.push({ [field]: { $ne: value } });
              break;
            case "<":
              query.$or.push({ [field]: { $lt: value } });
              break;
            case "<=":
              query.$or.push({ [field]: { $lte: value } });
              break;
            case ">":
              query.$or.push({ [field]: { $gt: value } });
              break;
            case ">=":
              query.$or.push({ [field]: { $gte: value } });
              break;
            case "contains":
              query.$or.push({ [field]: { $regex: value, $options: "i" } });
              break;
            case "doesnotcontain":
              query.$or.push({ [field]: { $not: { $regex: value, $options: "i" } } });
              break;
            case "startswith":
              query.$or.push({ [field]: { $regex: "^" + value, $options: "i" } });
              break;
            case "doesnotstartwith":
              query.$or.push({ [field]: { $not: { $regex: "^" + value, $options: "i" } } });
              break;
            case "endswith":
              query.$or.push({ [field]: { $regex: value + "$", $options: "i" } });
              break;
            case "doesnotendwith":
              query.$or.push({ [field]: { $not: { $regex: value + "$", $options: "i" } } });
              break;
            case "empty":
              query.$or.push({ [field]: { $in: [null, ""] } });
              break;
            case "notempty":
              query.$or.push({ [field]: { $nin: [null, ""] } });
              break;
            case "between":
              if (Array.isArray(value) && value.length === 2) {
                query.$or.push({ [field]: { $gte: value[0], $lte: value[1] } });
              }
              break;
            case "notbetween":
              if (Array.isArray(value) && value.length === 2) {
                query.$or.push({ [field]: { $not: { $gte: value[0], $lte: value[1] } } });
              }
              break;
            case "exclude":
              if (Array.isArray(value)) query.$or.push({ [field]: { $nin: value } });
              break;
            default:
              query.$or.push({ [field]: value });
          }

          i += 2; // Skip operator or value
        } else if (clause.args && clause.func) {
          const field = clause.args[0]?.ref?.[0];
          const value = clause.args[1]?.val;
          if (!field || value == null) continue;

          query.$or = query.$or || [];

          query.$or = query.$or || [];

          switch (clause.func.toLowerCase()) {
            case "contains":
              query.$or.push({ [field]: { $regex: value, $options: "i" } });
              break;
            case "doesnotcontain":
              query.$or.push({ [field]: { $not: { $regex: value, $options: "i" } } });
              break;
            case "startswith":
              query.$or.push({ [field]: { $regex: "^" + value, $options: "i" } });
              break;
            case "doesnotstartwith":
              query.$or.push({ [field]: { $not: { $regex: "^" + value, $options: "i" } } });
              break;
            case "endswith":
              query.$or.push({ [field]: { $regex: value + "$", $options: "i" } });
              break;
            case "doesnotendwith":
              query.$or.push({ [field]: { $not: { $regex: value + "$", $options: "i" } } });
              break;
            case "eq":
            case "=":
              query.$or.push({ [field]: value });
              break;
            case "ne":
              query.$or.push({ [field]: { $ne: value } });
              break;
            case "lt":
              query.$or.push({ [field]: { $lt: value } });
              break;
            case "le":
              query.$or.push({ [field]: { $lte: value } });
              break;
            case "gt":
              query.$or.push({ [field]: { $gt: value } });
              break;
            case "ge":
              query.$or.push({ [field]: { $gte: value } });
              break;
            case "empty":
              query.$or.push({ [field]: { $in: [null, ""] } });
              break;
            case "notempty":
              query.$or.push({ [field]: { $nin: [null, ""] } });
              break;
            case "between":
              if (Array.isArray(value) && value.length === 2) {
                query.$or.push({ [field]: { $gte: value[0], $lte: value[1] } });
              }
              break;
            case "notbetween":
              if (Array.isArray(value) && value.length === 2) {
                query.$or.push({ [field]: { $not: { $gte: value[0], $lte: value[1] } } });
              }
              break;
            case "exclude":
              if (Array.isArray(value)) query.$or.push({ [field]: { $nin: value } });
              break;
            default:
              query.$or.push({ [field]: value });
          }
        }
      }

      console.log("MongoDB Query:", JSON.stringify(query, null, 2));
      return query;
    }


    // ------------------------------
    // Prepare MongoDB query
    // ------------------------------
    let mongoFilter = {};
    let projection = null;
    let sort = null;
    let skip = 0;
    let limit = 20;
    let count = false;

    // handle $filter dynamically
    if (req.query.SELECT?.where?.length) {
      const filters = await buildMongoFilter(req.query.SELECT.where);
      Object.assign(mongoFilter, filters);
      if (filters.length === 1) Object.assign(mongoFilter, filters[0]);
      else if (filters.length > 1) mongoFilter.$and = filters;
    }

    // ------------------------------
    // handle $search dynamically
    // ------------------------------
    if (req.query?.SELECT.search) {
      let searchTerm = "";
      try {
        searchTerm = JSON.parse(req._queryOptions.$search);
      } catch {
        searchTerm = req.query?.SELECT.search[0]?.val || "";
      }

      const columns = req.query.SELECT?.columns || [];
      const searchableFields = columns.map((c) => c?.ref?.[0]).filter(Boolean);
      const searchConditions = searchableFields.map((f) => {
        return { [f]: { $regex: searchTerm, $options: "i" } };
      });

      mongoFilter.$and = mongoFilter.$and || [];
      mongoFilter.$and.push({ $or: searchConditions });
    }

    // ------------------------------
    // handle Include / Exclude dynamically
    // ------------------------------

    // ------------------------------
    // handle $select dynamically
    // ------------------------------
    if (req.query.SELECT?.columns?.length) {
      projection = {};
      req.query.SELECT.columns?.forEach((c) => {
        const field = c?.ref?.[0];
        if (field) projection[field] = 1;
      });
    }

    if (req.params && Object.keys(req?.params).length) {
      const paramConditions = Object.entries(req.params[0]).map(
        ([key, value]) => {
          if (value === null) return { [key]: { $eq: null } };
          else if (value === "")
            return { $or: [{ [key]: { $eq: null } }, { [key]: { $eq: "" } }] };
          else return { [key]: { $eq: value } };
        }
      );
      mongoFilter.$and = mongoFilter.$and || [];
      mongoFilter.$and.push(...paramConditions);
    }

    // ------------------------------
    // handle $orderby dynamically
    // ------------------------------
    if (req.query.SELECT?.orderBy?.length) {
      sort = {};
      req.query.SELECT.orderBy.forEach((o) => {
        const field = o?.ref?.[0];
        if (field) sort[field] = o.sort?.toLowerCase() === "desc" ? -1 : 1;
      });
    }

    // ------------------------------
    // handle $top, $skip and $count
    // ------------------------------
    if (req.query.SELECT?.limit?.rows?.val)
      limit = parseInt(req.query.SELECT.limit.rows.val);
    if (req.query.SELECT?.limit?.offset?.val)
      skip = parseInt(req.query.SELECT.limit?.offset?.val);
    if (req.query.SELECT?.count !== undefined)
      count = req.query.SELECT.count === true;

    try {
      console.log("query");
      if (req.query.SELECT?.columns?.some((c) => c.expand)) {
        const expandFields = req.query.SELECT.columns
          .filter((c) => c.expand)
          .map((c) => ({ field: c.ref[0], expand: c.expand }));

        const pipeline = await buildAggregationPipeline(
          entity,
          mongoFilter,
          expandFields
        );

        const result = await database
          .collection(entity)
          .aggregate(pipeline)
          .toArray();
        console.log(result);

        return result;
      } else {
        // fallback to normal find
        console.log(mongoFilter);
        function transformDateOrQuery(query) {
          if (!query || !Array.isArray(query.$or)) return query;

          query.$or = query.$or.map(cond => {
            if (!cond || typeof cond !== 'object') return cond;

            // Only touch the RequestDate property (if present)
            if (!Object.prototype.hasOwnProperty.call(cond, 'RequestDate')) return cond;

            const newCond = { ...cond };
            const val = newCond.RequestDate;

            // Case 1: RequestDate is a date string
            if (typeof val === 'string' && !isNaN(Date.parse(val))) {
              const d = new Date(val);
              const start = new Date(d); start.setUTCHours(0, 0, 0, 0);
              const end = new Date(d); end.setUTCHours(23, 59, 59, 999);

              newCond.RequestDate = { $gte: start.toISOString(), $lte: end.toISOString() };
              return newCond;
            }

            // Optional: Case 2: RequestDate is {$eq: "YYYY-MM-DD"} → convert $eq to range
            if (val && typeof val === 'object' && typeof val.$eq === 'string' && !isNaN(Date.parse(val.$eq))) {
              const d = new Date(val.$eq);
              const start = new Date(d); start.setUTCHours(0, 0, 0, 0);
              const end = new Date(d); end.setUTCHours(23, 59, 59, 999);

              // Keep other operators (if any), but replace $eq with range
              const { $eq, ...rest } = val;
              newCond.RequestDate = { ...rest, $gte: start.toISOString(), $lte: end.toISOString() };
              return newCond;
            }

            // Otherwise leave it as-is
            return cond;
          });

          return query;
        }



        mongoFilter = transformDateOrQuery(mongoFilter);
        console.log(mongoFilter);


        let cursor = collection.find(mongoFilter);
        if (projection) cursor = cursor.project(projection);
        if (sort) cursor = cursor.sort(sort);
        if (skip) cursor = cursor.skip(skip);
        if (limit) cursor = cursor.limit(limit);
        const result = await cursor.toArray();
        if (count)
          result["$count"] = await collection.countDocuments(mongoFilter);
        return result;
      }

      let cursor = collection.find(mongoFilter);

      if (projection) cursor = cursor.project(projection);
      if (sort) cursor = cursor.sort(sort);
      if (skip) cursor = cursor.skip(skip);
      if (limit) cursor = cursor.limit(limit);

      const result = await cursor.toArray();

      if (count) {
        const totalCount = await collection.countDocuments(mongoFilter);
        result["$count"] = totalCount;
        return result;
      }

      return result;
    } catch (err) {
      console.error("MongoDB Read Error:", err);
      throw err;
    }
  },
  // MongoDB Update Function
  async mongoUpdate(entity, data, filters) {
    const { database } = await getConnection();
    const collection = database.collection(entity);
    try {
      const result = await collection.updateOne(filters, { $set: data });
      return result.modifiedCount > 0
        ? "Update successful"
        : "No records updated";
    } catch (err) {
      console.error("MongoDB Update Error:", err);
      throw err;
    }
  },
  // MongoDB Delete Function
  async mongoDelete(entity, filters) {
    const { database } = await getConnection();
    const collection = database.collection(entity);
    try {
      const result = await collection.deleteOne(filters);
      return result.deletedCount > 0
        ? "Delete successful"
        : "No records deleted";
    } catch (err) {
      console.error("MongoDB Delete Error:", err);
      throw err;
    }
  },
};
