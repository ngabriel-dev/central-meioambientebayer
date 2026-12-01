import { Label } from '@/components/ui/label';
import { Select,SelectContent,SelectItem,SelectTrigger,SelectValue } from '@/components/ui/select';
export function BISelect({label,value,onChange,options}:{label:string;value:string;onChange:(v:string)=>void;options:{value:string;label:string}[]}) {
 return <div className="min-w-0"><Label>{label}</Label><Select value={value} onValueChange={onChange}><SelectTrigger className="w-full min-w-0" aria-label={label}><SelectValue /></SelectTrigger><SelectContent>{options.map(o=><SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>)}</SelectContent></Select></div>;
}
export const num=(v:number)=>v.toLocaleString('pt-BR',{maximumFractionDigits:3});
