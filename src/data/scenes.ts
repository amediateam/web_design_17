// Publicly observed sequence; all copy below independently authored.
export const scenes=[
{id:'start',label:'Start',title:'Understand the people behind engagement',body:'Explore a sample audience journey.'},
{id:'connection',label:'Connection',title:'Account authorization',body:'The reference describes an official Meta authorization process. This preview never connects an account.'},
{id:'stage',label:'Stage',title:'Notice recurring engagement',body:'Illustrative activity makes recurring interactions easier to recognize.'},
{id:'insight',label:'First insight',title:'Reveal a recurring participant',body:'A synthetic example explains how context can accompany an engagement signal.'},
{id:'action',label:'Action',title:'Start a conversation',body:'Practice a local-only response with fictional data.'},
{id:'result',label:'Result',title:'Review what changed',body:'Illustrative follow-up activity, not real measurement.'},
{id:'next-post',label:'Next post',title:'Plan the next publication',body:'An example schedule, not a prediction.'},
{id:'audience',label:'Real audience',title:'Compare two audience groups',body:'Illustrative distribution of followers and active participants.'},
{id:'invite',label:'Invite',title:'Explore the reference',body:'Access to the real service is outside this preview.'}
] as const;
export const sceneIds=scenes.map(s=>s.id);
export type SceneId=typeof scenes[number]['id'];