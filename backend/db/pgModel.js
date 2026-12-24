/**
 * Micro-Module: PostgreSQL Model & Query Adapter
 * =============================================================================
 * Bridges expressive JavaScript model operations (`find`, `findOne`, `findById`,
 * `create`, `findByIdAndUpdate`, `countDocuments`, `populate`, `select`, `sort`,
 * `skip`, `limit`, `.save()`) onto clean parameterized PostgreSQL SQL queries.
 *
 * Every returned record includes both `id` and `_id` (the PostgreSQL UUID) so
 * existing frontend React components continue to work with zero breaking changes.
 */
import crypto from 'crypto';
import { query } from '../config/db.js';
import { isValidId } from './idUtils.js';

const registry = new Map();

export const registerPgModel = (name, model) => {
    registry.set(name, model);
};

export const getPgModel = (name) => registry.get(name);

const isPlainObject = (val) =>
    Boolean(val) && typeof val === 'object' && !Array.isArray(val) && !(val instanceof Date);

const serializeValue = (val, isJsonb) => {
    if (val === undefined) return undefined;
    if (val === null) return null;
    if (isJsonb) return JSON.stringify(val);
    if (val instanceof Date) return val;
    return val;
};

/**
 * Create a PostgreSQL-backed model repository for a table.
 */
export const createPgModel = ({
    modelName,
    tableName,
    fieldMap, // { jsKey: 'sql_col' }
    jsonbFields = [],
    numberFields = [],
    hiddenFields = [],
    defaults = {},
    populates = {}, // { path: { model: 'Product', isArray?: boolean, nestedKey?: string } }
    virtuals = {},
    methods = {},
    statics = {},
    preSave = null,
    postSave = null,
    postRemove = null,
}) => {
    const jsonbSet = new Set(jsonbFields);
    const numberSet = new Set(numberFields);
    const hiddenSet = new Set(hiddenFields);
    const colToJs = Object.fromEntries(Object.entries(fieldMap).map(([js, col]) => [col, js]));

    const resolveColumn = (jsField) => {
        if (jsField === '_id' || jsField === 'id') return { col: 'id', isJsonPath: false };
        if (fieldMap[jsField]) return { col: fieldMap[jsField], isJsonPath: false };
        if (jsField.includes('.')) {
            const [rootJs, ...rest] = jsField.split('.');
            const rootCol = fieldMap[rootJs];
            if (rootCol) return { col: rootCol, rootJs, path: rest, isJsonPath: true };
        }
        return null;
    };

    const coerceValueForColumn = (jsField, val) => {
        if (val === undefined) return undefined;
        if (val === null) return null;
        if (numberSet.has(jsField) && typeof val !== 'object') return Number(val);
        return val;
    };

    const buildCondition = (jsField, cond, params) => {
        const meta = resolveColumn(jsField);
        if (!meta) return 'TRUE';

        // Handle JSONB nested path like 'shiprocket.awbCode' or 'items.product'
        if (meta.isJsonPath) {
            const leaf = meta.path.join('.');
            if (meta.rootJs === 'items' && leaf === 'product') {
                params.push(JSON.stringify([{ product: String(cond) }]));
                return `${meta.col} @> $${params.length}::jsonb`;
            }
            const jsonExpr = meta.path.reduce((acc, key, idx) => {
                const op = idx === meta.path.length - 1 ? '->>' : '->';
                return `${acc}${op}'${key.replace(/[^a-zA-Z0-9_]/g, '')}'`;
            }, meta.col);

            if (isPlainObject(cond)) {
                const parts = [];
                if (cond.$exists !== undefined) {
                    parts.push(cond.$exists ? `(${jsonExpr}) IS NOT NULL` : `(${jsonExpr}) IS NULL`);
                }
                if (cond.$ne !== undefined) {
                    if (cond.$ne === null) parts.push(`(${jsonExpr}) IS NOT NULL`);
                    else {
                        params.push(String(cond.$ne));
                        parts.push(`(${jsonExpr}) IS DISTINCT FROM $${params.length}`);
                    }
                }
                return parts.length ? parts.join(' AND ') : 'TRUE';
            }

            if (cond === null) return `(${jsonExpr}) IS NULL`;
            params.push(String(cond));
            return `(${jsonExpr}) = $${params.length}`;
        }

        const col = meta.col;
        if (cond === null) return `${col} IS NULL`;

        if (!isPlainObject(cond) || cond instanceof Date || cond instanceof RegExp) {
            if (cond instanceof RegExp) {
                params.push(`%${cond.source.replace(/^\^|\$$/g, '')}%`);
                return `${col} ILIKE $${params.length}`;
            }
            // Prevent UUID cast error when querying id with invalid UUID
            if ((jsField === '_id' || jsField === 'id') && !isValidId(cond)) {
                return 'FALSE';
            }
            params.push(coerceValueForColumn(jsField, cond));
            return `${col} = $${params.length}`;
        }

        const clauses = [];
        if (cond.$regex !== undefined) {
            const raw = cond.$regex instanceof RegExp ? cond.$regex.source : String(cond.$regex);
            const cleaned = raw.replace(/^\^|\$$/g, '').replace(/\\(.)/g, '$1');
            params.push(`%${cleaned}%`);
            clauses.push(`${col} ILIKE $${params.length}`);
        }
        if (cond.$ne !== undefined) {
            if (cond.$ne === null) {
                clauses.push(`${col} IS NOT NULL`);
            } else {
                params.push(coerceValueForColumn(jsField, cond.$ne));
                clauses.push(`(${col} IS NULL OR ${col} <> $${params.length})`);
            }
        }
        if (cond.$in !== undefined) {
            const arr = Array.isArray(cond.$in) ? cond.$in : [];
            if (arr.length === 0) return 'FALSE';
            const placeholders = arr.map((v) => {
                params.push(coerceValueForColumn(jsField, v));
                return `$${params.length}`;
            });
            clauses.push(`${col} IN (${placeholders.join(', ')})`);
        }
        if (cond.$nin !== undefined) {
            const arr = Array.isArray(cond.$nin) ? cond.$nin : [];
            if (arr.length > 0) {
                const placeholders = arr.map((v) => {
                    params.push(coerceValueForColumn(jsField, v));
                    return `$${params.length}`;
                });
                clauses.push(`(${col} IS NULL OR ${col} NOT IN (${placeholders.join(', ')}))`);
            }
        }
        if (cond.$gt !== undefined) {
            params.push(cond.$gt instanceof Date ? cond.$gt : Number(cond.$gt));
            clauses.push(`${col} > $${params.length}`);
        }
        if (cond.$gte !== undefined) {
            params.push(cond.$gte instanceof Date ? cond.$gte : Number(cond.$gte));
            clauses.push(`${col} >= $${params.length}`);
        }
        if (cond.$lt !== undefined) {
            params.push(cond.$lt instanceof Date ? cond.$lt : Number(cond.$lt));
            clauses.push(`${col} < $${params.length}`);
        }
        if (cond.$lte !== undefined) {
            params.push(cond.$lte instanceof Date ? cond.$lte : Number(cond.$lte));
            clauses.push(`${col} <= $${params.length}`);
        }
        if (cond.$exists !== undefined) {
            clauses.push(cond.$exists ? `${col} IS NOT NULL` : `${col} IS NULL`);
        }

        return clauses.length ? `(${clauses.join(' AND ')})` : 'TRUE';
    };

    const buildWhere = (filter, params) => {
        if (!filter || Object.keys(filter).length === 0) return 'TRUE';
        const parts = [];

        for (const [key, val] of Object.entries(filter)) {
            if (val === undefined) continue;

            if (key === '$or' && Array.isArray(val)) {
                const orClauses = val.map((sub) => buildWhere(sub, params)).filter(Boolean);
                if (orClauses.length) parts.push(`(${orClauses.join(' OR ')})`);
                continue;
            }
            if (key === '$and' && Array.isArray(val)) {
                const andClauses = val.map((sub) => buildWhere(sub, params)).filter(Boolean);
                if (andClauses.length) parts.push(`(${andClauses.join(' AND ')})`);
                continue;
            }
            if (key === '$text' && val?.$search) {
                const q = String(val.$search).trim();
                if (q) {
                    params.push(`%${q}%`);
                    const pIdx = params.length;
                    const textCols = ['name', 'description', 'category'].filter((c) => fieldMap[c]);
                    if (textCols.length) {
                        parts.push(`(${textCols.map((c) => `${fieldMap[c]} ILIKE $${pIdx}`).join(' OR ')})`);
                    }
                }
                continue;
            }

            parts.push(buildCondition(key, val, params));
        }

        return parts.length ? parts.join(' AND ') : 'TRUE';
    };

    const parseSelect = (selectStr) => {
        if (!selectStr) return null;
        const tokens = String(selectStr).trim().split(/\s+/).filter(Boolean);
        const include = new Set();
        const exclude = new Set();
        const forceInclude = new Set();

        for (const t of tokens) {
            if (t.startsWith('-')) exclude.add(t.slice(1));
            else if (t.startsWith('+')) forceInclude.add(t.slice(1));
            else include.add(t);
        }
        return { include, exclude, forceInclude };
    };

    const hydrateRow = (row, selectSpec = null) => {
        if (!row) return null;
        const parsedSelect = parseSelect(selectSpec);
        const data = {
            _id: row.id,
            id: row.id,
        };

        for (const [sqlCol, value] of Object.entries(row)) {
            if (sqlCol === 'id') continue;
            const jsKey = colToJs[sqlCol] || sqlCol;

            if (hiddenSet.has(jsKey) && !parsedSelect?.forceInclude.has(jsKey) && !parsedSelect?.include.has(jsKey)) {
                continue;
            }
            if (parsedSelect) {
                if (parsedSelect.exclude.has(jsKey)) continue;
                if (parsedSelect.include.size > 0 && !parsedSelect.include.has(jsKey) && !parsedSelect.forceInclude.has(jsKey)) {
                    continue;
                }
            }

            let finalVal = value;
            if (finalVal !== null && finalVal !== undefined && numberSet.has(jsKey)) {
                finalVal = Number(finalVal);
            }
            data[jsKey] = finalVal;
        }

        return new ModelDoc(data);
    };

    const applyPopulate = async (docs, populatePaths) => {
        const list = Array.isArray(docs) ? docs : docs ? [docs] : [];
        if (list.length === 0 || populatePaths.length === 0) return docs;

        for (const popPath of populatePaths) {
            const cfg = populates[popPath];
            if (!cfg) continue;
            const TargetModel = getPgModel(cfg.model);
            if (!TargetModel) continue;

            const ids = new Set();
            for (const doc of list) {
                if (popPath === 'items.product' && Array.isArray(doc.items)) {
                    for (const it of doc.items) {
                        const pid = it.product?._id || it.product;
                        if (isValidId(pid)) ids.add(String(pid));
                    }
                } else if (popPath === 'cart.product' && Array.isArray(doc.cart)) {
                    for (const it of doc.cart) {
                        const pid = it.product?._id || it.product;
                        if (isValidId(pid)) ids.add(String(pid));
                    }
                } else if (cfg.isArray && Array.isArray(doc[popPath])) {
                    for (const pid of doc[popPath]) {
                        const raw = pid?._id || pid;
                        if (isValidId(raw)) ids.add(String(raw));
                    }
                } else if (doc[popPath]) {
                    const raw = doc[popPath]?._id || doc[popPath];
                    if (isValidId(raw)) ids.add(String(raw));
                }
            }

            if (ids.size === 0) continue;
            const relatedDocs = await TargetModel.find({ _id: { $in: Array.from(ids) } });
            const mapById = new Map(relatedDocs.map((d) => [String(d._id), d.toObject ? d.toObject() : d]));

            for (const doc of list) {
                if (popPath === 'items.product' && Array.isArray(doc.items)) {
                    doc.items = doc.items.map((it) => {
                        const pid = String(it.product?._id || it.product || '');
                        return mapById.has(pid) ? { ...it, product: mapById.get(pid) } : it;
                    });
                } else if (popPath === 'cart.product' && Array.isArray(doc.cart)) {
                    doc.cart = doc.cart.map((it) => {
                        const pid = String(it.product?._id || it.product || '');
                        return mapById.has(pid) ? { ...it, product: mapById.get(pid) } : it;
                    });
                } else if (cfg.isArray && Array.isArray(doc[popPath])) {
                    doc[popPath] = doc[popPath]
                        .map((pid) => mapById.get(String(pid?._id || pid)) || null)
                        .filter(Boolean);
                } else if (doc[popPath]) {
                    const raw = String(doc[popPath]?._id || doc[popPath]);
                    if (mapById.has(raw)) doc[popPath] = mapById.get(raw);
                }
            }
        }

        return docs;
    };

    const persistInsert = async (docData) => {
        const cols = [];
        const vals = [];
        const placeholders = [];

        const record = { ...docData };
        for (const [k, defVal] of Object.entries(defaults)) {
            if (record[k] === undefined) {
                record[k] = typeof defVal === 'function' ? defVal() : structuredClone(defVal);
            }
        }

        if (!record.id && !record._id) {
            const generated = crypto.randomUUID();
            record.id = generated;
            record._id = generated;
        } else {
            record.id = record.id || record._id;
            record._id = record.id;
        }

        cols.push('id');
        vals.push(record.id);
        placeholders.push(`$${vals.length}`);

        for (const [jsKey, sqlCol] of Object.entries(fieldMap)) {
            if (jsKey === 'id' || jsKey === '_id') continue;
            if (record[jsKey] === undefined) continue;
            cols.push(sqlCol);
            vals.push(serializeValue(record[jsKey], jsonbSet.has(jsKey)));
            placeholders.push(`$${vals.length}`);
        }

        const sql = `INSERT INTO ${tableName} (${cols.join(', ')}) VALUES (${placeholders.join(', ')}) RETURNING *`;
        const res = await query(sql, vals);
        return res.rows[0];
    };

    const persistUpdateById = async (id, docData) => {
        const sets = [];
        const vals = [];

        for (const [jsKey, sqlCol] of Object.entries(fieldMap)) {
            if (jsKey === 'id' || jsKey === '_id' || jsKey === 'createdAt' || jsKey === 'updatedAt') continue;
            if (docData[jsKey] === undefined) continue;
            vals.push(serializeValue(docData[jsKey], jsonbSet.has(jsKey)));
            sets.push(`${sqlCol} = $${vals.length}`);
        }

        sets.push('updated_at = NOW()');
        vals.push(id);
        const sql = `UPDATE ${tableName} SET ${sets.join(', ')} WHERE id = $${vals.length} RETURNING *`;
        const res = await query(sql, vals);
        return res.rows[0];
    };

    class ModelDoc {
        constructor(initial = {}) {
            Object.assign(this, initial);
            this._isNew = !initial._id && !initial.id;
            this._modified = new Set(Object.keys(initial));

            for (const [k, defVal] of Object.entries(defaults)) {
                if (this[k] === undefined) {
                    this[k] = typeof defVal === 'function' ? defVal() : structuredClone(defVal);
                }
            }

            // Attach instance virtual getters (non-enumerable so Object.assign skips them)
            for (const [vKey, getter] of Object.entries(virtuals)) {
                Object.defineProperty(this, vKey, {
                    enumerable: false,
                    configurable: true,
                    get: () => getter.call(this),
                });
            }

            // Attach instance methods
            for (const [mKey, fn] of Object.entries(methods)) {
                Object.defineProperty(this, mKey, {
                    enumerable: false,
                    configurable: true,
                    value: fn.bind(this),
                });
            }
        }

        isModified(field) {
            return this._isNew || this._modified.has(field);
        }

        get isNew() {
            return this._isNew;
        }

        toObject() {
            const out = {};
            for (const [k, v] of Object.entries(this)) {
                if (k.startsWith('_') && k !== '_id') continue;
                if (typeof v === 'function') continue;
                out[k] = v;
            }
            return out;
        }

        toJSON() {
            return this.toObject();
        }

        async save() {
            if (preSave) {
                await preSave.call(this);
            }

            // Normalize populated fields back to UUIDs if saving an Order/User
            const snapshot = { ...this };
            for (const [popPath, cfg] of Object.entries(populates)) {
                if (popPath === 'items.product' && Array.isArray(snapshot.items)) {
                    snapshot.items = snapshot.items.map((it) => ({
                        ...it,
                        product: it.product?._id || it.product,
                    }));
                } else if (popPath === 'cart.product' && Array.isArray(snapshot.cart)) {
                    snapshot.cart = snapshot.cart.map((it) => ({
                        ...it,
                        product: it.product?._id || it.product,
                    }));
                } else if (cfg.isArray && Array.isArray(snapshot[popPath])) {
                    snapshot[popPath] = snapshot[popPath].map((p) => p?._id || p);
                }
            }

            let row;
            if (this._isNew) {
                row = await persistInsert(snapshot);
                this._isNew = false;
            } else {
                row = await persistUpdateById(this._id || this.id, snapshot);
            }

            if (row) {
                const hydrated = hydrateRow(row);
                const plain = hydrated.toObject();
                for (const vKey of Object.keys(virtuals)) {
                    delete plain[vKey];
                }
                Object.assign(this, plain);
            }

            if (postSave) {
                await postSave.call(this);
            }

            return this;
        }

        async updateOne(updateObj) {
            return Model.findByIdAndUpdate(this._id || this.id, updateObj, { new: true });
        }

        async populate(path) {
            return applyPopulate(this, [path]);
        }
    }

    const createChain = (mode, filterOrId) => {
        const state = {
            sortObj: null,
            skipNum: 0,
            limitNum: null,
            selectStr: null,
            populatePaths: [],
        };

        const execute = async () => {
            if (mode === 'byId') {
                if (!isValidId(filterOrId)) return null;
                const res = await query(`SELECT * FROM ${tableName} WHERE id = $1 LIMIT 1`, [String(filterOrId)]);
                const doc = hydrateRow(res.rows[0], state.selectStr);
                if (!doc) return null;
                return applyPopulate(doc, state.populatePaths);
            }

            const params = [];
            const whereSql = buildWhere(filterOrId, params);

            let orderSql = '';
            if (state.sortObj && Object.keys(state.sortObj).length > 0) {
                const sortParts = [];
                for (const [k, dir] of Object.entries(state.sortObj)) {
                    const meta = resolveColumn(k);
                    if (meta && !meta.isJsonPath) {
                        sortParts.push(`${meta.col} ${dir === -1 || dir === 'desc' ? 'DESC' : 'ASC'}`);
                    }
                }
                if (sortParts.length) orderSql = ` ORDER BY ${sortParts.join(', ')}`;
            }

            const limitSql = mode === 'one'
                ? ' LIMIT 1'
                : state.limitNum
                    ? ` LIMIT ${parseInt(state.limitNum, 10)}`
                    : '';
            const offsetSql = state.skipNum ? ` OFFSET ${parseInt(state.skipNum, 10)}` : '';

            const sql = `SELECT * FROM ${tableName} WHERE ${whereSql}${orderSql}${limitSql}${offsetSql}`;
            const res = await query(sql, params);

            if (mode === 'one') {
                const doc = hydrateRow(res.rows[0], state.selectStr);
                if (!doc) return null;
                return applyPopulate(doc, state.populatePaths);
            }

            const docs = res.rows.map((r) => hydrateRow(r, state.selectStr));
            return applyPopulate(docs, state.populatePaths);
        };

        const chain = {
            sort(obj) {
                state.sortObj = obj;
                return chain;
            },
            skip(n) {
                state.skipNum = Number(n) || 0;
                return chain;
            },
            limit(n) {
                state.limitNum = Number(n) || 0;
                return chain;
            },
            select(str) {
                state.selectStr = str;
                return chain;
            },
            populate(path) {
                state.populatePaths.push(path);
                return chain;
            },
            then(resolve, reject) {
                return execute().then(resolve, reject);
            },
            catch(reject) {
                return execute().catch(reject);
            },
        };

        return chain;
    };

    const applyUpdateToDoc = (doc, update) => {
        const hasOps = Object.keys(update).some((k) => k.startsWith('$'));
        if (!hasOps) {
            Object.assign(doc, update);
            return doc;
        }
        if (update.$set) {
            for (const [k, v] of Object.entries(update.$set)) {
                if (k.includes('.')) {
                    const [root, leaf] = k.split('.');
                    doc[root] = { ...(doc[root] || {}), [leaf]: v };
                } else {
                    doc[k] = v;
                }
            }
        }
        if (update.$unset) {
            for (const k of Object.keys(update.$unset)) {
                doc[k] = null;
            }
        }
        if (update.$inc) {
            for (const [k, delta] of Object.entries(update.$inc)) {
                doc[k] = (Number(doc[k]) || 0) + Number(delta);
            }
        }
        if (update.$push) {
            for (const [k, val] of Object.entries(update.$push)) {
                const arr = Array.isArray(doc[k]) ? [...doc[k]] : [];
                arr.push(val);
                doc[k] = arr;
            }
        }
        return doc;
    };

    const Model = class extends ModelDoc {
        static find(filter = {}) {
            return createChain('many', filter);
        }

        static findOne(filter = {}) {
            return createChain('one', filter);
        }

        static findById(id) {
            return createChain('byId', id);
        }

        static async create(data) {
            const doc = new Model(data);
            return doc.save();
        }

        static async countDocuments(filter = {}) {
            const params = [];
            const whereSql = buildWhere(filter, params);
            const res = await query(`SELECT COUNT(*)::int AS cnt FROM ${tableName} WHERE ${whereSql}`, params);
            return res.rows[0]?.cnt || 0;
        }

        static async findByIdAndUpdate(id, update, options = {}) {
            if (!isValidId(id)) return null;
            const existing = await Model.findById(id);
            if (!existing) {
                if (!options.upsert) return null;
                return Model.create(applyUpdateToDoc(new Model({}), update).toObject());
            }
            applyUpdateToDoc(existing, update);
            const row = await persistUpdateById(id, existing);
            return hydrateRow(row);
        }

        static async findOneAndUpdate(filter, update, options = {}) {
            const existing = await Model.findOne(filter);
            if (!existing) {
                if (!options.upsert) return null;
                const seed = { ...filter };
                delete seed.$or;
                delete seed.$and;
                return Model.create(applyUpdateToDoc(new Model(seed), update).toObject());
            }
            applyUpdateToDoc(existing, update);
            const row = await persistUpdateById(existing._id, existing);
            return hydrateRow(row);
        }

        static async findByIdAndDelete(id) {
            if (!isValidId(id)) return null;
            const res = await query(`DELETE FROM ${tableName} WHERE id = $1 RETURNING *`, [String(id)]);
            const doc = hydrateRow(res.rows[0]);
            if (doc && postRemove) await postRemove.call(doc);
            return doc;
        }

        static async findOneAndDelete(filter) {
            const existing = await Model.findOne(filter);
            if (!existing) return null;
            return Model.findByIdAndDelete(existing._id);
        }

        static async deleteOne(filter) {
            const existing = await Model.findOne(filter);
            if (!existing) return { deletedCount: 0 };
            await Model.findByIdAndDelete(existing._id);
            return { deletedCount: 1 };
        }

        static async deleteMany(filter = {}) {
            const params = [];
            const whereSql = buildWhere(filter, params);
            const res = await query(`DELETE FROM ${tableName} WHERE ${whereSql}`, params);
            return { deletedCount: res.rowCount || 0 };
        }
    };

    for (const [sKey, sFn] of Object.entries(statics)) {
        Model[sKey] = sFn.bind(Model);
    }

    registerPgModel(modelName, Model);
    return Model;
};
