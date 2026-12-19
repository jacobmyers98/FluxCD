// Public gateway for HeyForm: lets a POST /graphql through only when every root field of the
// GraphQL document is one a form visitor needs (load the form, start it, submit it).
const ALLOWED = ['publicForm', 'openForm', 'completeSubmission'];

// Root field names of a GraphQL document, or null if it uses anything unusual
// (several operations, fragments, spreads, directives, subscriptions).
function rootFields(q) {
    q = q.replace(/"""[\s\S]*?"""/g, '""').replace(/"(?:[^"\\\n]|\\.)*"/g, '""').replace(/#[^\n]*/g, '');
    if (/@|\.\.\.|\bfragment\b|\bsubscription\b/.test(q)) return null;
    const fields = [];
    let depth = 0, parens = 0, ops = 0, pendingAlias = false;
    const re = /[{}()]|[_A-Za-z][_0-9A-Za-z]*|:/g;
    let m;
    while ((m = re.exec(q)) !== null) {
        const t = m[0];
        if (t === '(') { parens++; continue; }
        if (t === ')') { parens--; continue; }
        if (parens > 0) continue;
        if (t === '{') { if (depth === 0) ops++; depth++; continue; }
        if (t === '}') { depth--; continue; }
        if (depth !== 1) continue;
        if (t === ':') { pendingAlias = true; continue; }
        if (pendingAlias) { fields[fields.length - 1] = t; pendingAlias = false; continue; }
        fields.push(t);
    }
    if (ops !== 1 || depth !== 0 || parens !== 0 || fields.length === 0) return null;
    return fields;
}

function graphql(r) {
    if ((r.headersIn['Content-Type'] || '').toLowerCase().indexOf('application/json') !== 0) return r.return(415);
    let body;
    try { body = JSON.parse(r.requestText || ''); } catch (e) { return r.return(400); }
    if (!body || typeof body !== 'object' || Array.isArray(body) || typeof body.query !== 'string' || body.query.length > 8192) return r.return(400);
    const fields = rootFields(body.query);
    if (!fields || !fields.every(f => ALLOWED.indexOf(f) !== -1)) {
        r.warn('blocked graphql: ' + (fields ? fields.join(',') : 'unparsable'));
        return r.return(403);
    }
    r.internalRedirect('@heyform');
}

export default { graphql, rootFields };
