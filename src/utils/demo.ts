export const demoHandle='@sample.reader';
export const demoAudience=[{label:'18–24',followers:44,engaged:25},{label:'25–34',followers:32,engaged:48},{label:'35–44',followers:16,engaged:19},{label:'45+',followers:8,engaged:8}] as const;
export function normalizeMessage(value:string){return value.trim().slice(0,240)}