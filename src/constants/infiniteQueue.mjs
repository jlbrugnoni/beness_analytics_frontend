// Refresh the loaded range as a unit so moved cases cannot leave stale page gaps.
export async function readQueuePages(fetchPage, depth=1) {
    let first,last;const rows=new Map();
    for(let page=1;page<=depth;page++) {
        const data=await fetchPage(page);
        first ||= data;last=data;
        for(const row of data.results)rows.set(row.id,row);
        if(!data.has_next)break;
    }
    return {...first,results:[...rows.values()],page:last.page,has_next:last.has_next,has_previous:false};
}
export function appendQueuePage(current,next) {
    const rows=new Map(current.results.map(row=>[row.id,row]));
    for(const row of next.results)rows.set(row.id,row);
    return {...next,results:[...rows.values()],has_previous:false};
}
