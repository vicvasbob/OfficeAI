export async function api<T>(path:string, init:RequestInit={}):Promise<T>{
  let response:Response;
  try {response=await fetch('/api'+path,{...init,credentials:'same-origin',headers:{'Content-Type':'application/json','X-Office-Request':'1',...init.headers}})}
  catch {throw new Error('No hay conexión con la oficina. Tu trabajo guardado sigue en la base de datos. Reintenta cuando vuelva la conexión.')}
  if(!response.ok){
    if(response.status===401 && path!='/auth/login')window.dispatchEvent(new Event('office-unauthorized'));
    const body=await response.json().catch(()=>({detail:'No se pudo completar la petición'}));
    const message=Array.isArray(body.detail)?body.detail.map((e:{message?:string;msg?:string})=>e.message||e.msg).join('. '):body.detail;
    throw new Error(message||'Se produjo un error. Recarga e inténtalo de nuevo.');
  }
  return response.json();
}
export const post=<T>(path:string,body:unknown={},headers:Record<string,string>={})=>api<T>(path,{method:'POST',body:JSON.stringify(body),headers});
export type AgentAppearance={hairstyle:'short'|'curly'|'long'|'bob';hair_color:string;accessory:'none'|'glasses'|'headset'|'cap';skin?:string};
export type Agent={id:string;name:string;function:string;department:string;color:string;appearance?:AgentAppearance};
export type Project={id:string;name:string;summary:string;status:string;agents:string[]};
export type Version={id:string;version:number;base_version:number;content:string;reason:string;source:string;status:string;created_at:string};
export type Doc={id:string;kind:string;title:string;scope:string;agent_id:string|null;project_id:string|null;head_version:number;archived:boolean;versions:Version[]};
export type Note={id:string;content:string;source:string;scope:string;agent_id:string|null;project_id:string|null;kind:string;status:string;verified_at:string|null;expires_at:string|null;stale:boolean;revision:number};
export type Source={id:string;kind:string;content:string;source:string;verified_at:string;scope:string;status:string;title?:string};
export type Context={sources:Source[];warnings:string[];used_characters:number;budget_characters:number;retrieved_at:string;omitted:number};
export type Task={requested_agent_id:string|null;interval_hours:number|null;next_run_at:string|null;schedule_id:string|null;route_reason:string|null;id:string;parent_id:string|null;project_id:string;agent_id:string;objective:string;status:string;result:string|null;sources:Source[];created_at:string;decision_id:string|null};
export type EventRow={id:number;actor:string;action:string;resource:string;project_id:string|null;agent_id:string|null;created_at:string;correlation_id:string};
export type Conversation={id:string;title:string;agent_id:string;project_id:string|null;created_at:string};
export type ChatMessage={id:string;role:string;content:string;sources:Source[];created_at:string};
export type User={id:string;username:string;role:string;agent_id:string|null};

