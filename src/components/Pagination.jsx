export default function Pagination({page,count,onChange}) {
 const total=Math.max(1,count), current=Math.max(0,Math.min(page,total-1));
 const start=Math.max(0,Math.min(current-1,total-3));
 return <nav aria-label="Pagination" className="premium-inline-pagination">
 <button type="button" className="btn btn-sm" disabled={current===0} onClick={()=>onChange(current-1)}>Previous</button>
 {Array.from({length:Math.min(3,total)},(_,i)=>start+i).map(i=><button type="button" key={i} className={"btn btn-sm "+(i===current?"counsellor-page-active":"")} aria-current={i===current?"page":undefined} onClick={()=>onChange(i)}>{i+1}</button>)}
 <button type="button" className="btn btn-sm" disabled={current>=total-1} onClick={()=>onChange(current+1)}>Next</button>
 </nav>;
}
