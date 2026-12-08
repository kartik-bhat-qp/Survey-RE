'use client';

import {useState} from 'react';
import {AiDataSourceSelection} from '@/components/dashboards/AiDataSourceSelection';
import {readQuestionStackSources,resolveStackSource} from '@/data/question-stack-source';
import {isStackEligible} from '@/data/question-stacks';
import type {PrototypeSurveyStack} from '@/data/prototype-survey-stacks';
import {MOCK_SURVEYS,type SurveyListItem} from '@/data/mock-survey-folders';
import {StackButton,StackDialog} from './StackControls';
import styles from './Stacks.module.css';

export function StackSurveyPicker({single=false,min=1,excluded=[],initialSelected=[],onClose,onSave,replace=false,advanceOnSelect=false,onSelectSurveyStack,initialSurveyStackId}:{single?:boolean;min?:number;excluded?:number[];initialSelected?:number[];onClose:()=>void;onSave:(surveys:SurveyListItem[])=>void;replace?:boolean;advanceOnSelect?:boolean;onSelectSurveyStack?:(stack:PrototypeSurveyStack)=>void;initialSurveyStackId?:number}){
 const [sourceType,setSourceType]=useState<'survey'|'survey-stack'>(initialSurveyStackId===undefined?'survey':'survey-stack');
 const [search,setSearch]=useState('');
 const [selected,setSelected]=useState<number[]>(initialSelected);
 function toggle(id:number){setSelected(current=>single?[id]:current.includes(id)?current.filter(value=>value!==id):[...current,id]);}
 return <StackDialog wide flush title={onSelectSurveyStack?'Select data source':advanceOnSelect?'Select survey':'Add survey'} onClose={onClose} footer={advanceOnSelect?undefined:<>
   <div className={styles.pickerSelection}>
     {!single&&selected.length<min&&<span className={styles.hint} role="status">Select at least {min} surveys</span>}
     <div className={styles.pickerChips}>{selected.map(id=>{
       const name=MOCK_SURVEYS.find(survey=>survey.id===id)?.name;
       return <button key={id} className={styles.chip} onClick={()=>setSelected(current=>current.filter(value=>value!==id))} aria-label={`Remove ${name}`} title={name}><span>{name}</span><span aria-hidden="true">×</span></button>;
     })}</div>
   </div>
   <div className={styles.actions}><StackButton disabled={selected.length<min} onClick={()=>onSave(selected.map(id=>MOCK_SURVEYS.find(survey=>survey.id===id)!))}>{replace?'Update':'Add survey'}</StackButton></div>
 </>}>
   {onSelectSurveyStack&&<div className={styles.tabs} role="tablist" aria-label="Source type"><button role="tab" aria-selected={sourceType==='survey'} onClick={()=>setSourceType('survey')}>Surveys</button><button role="tab" aria-selected={sourceType==='survey-stack'} onClick={()=>setSourceType('survey-stack')}>Survey Stacks</button></div>}
   {sourceType==='survey-stack'&&onSelectSurveyStack?<div className={styles.form}>
     <label>Find a Survey Stack <input type="search" value={search} onChange={event=>setSearch(event.target.value)}/></label>
     <table className={styles.table}><thead><tr><th>Survey Stack</th><th>Survey waves</th><th>Eligible mapped fields</th></tr></thead><tbody>
       {readQuestionStackSources().filter(stack=>stack.name.toLowerCase().includes(search.trim().toLowerCase())).map(stack=>{
         const source=resolveStackSource({id:'preview',name:stack.name,surveyId:stack.id,surveyStackId:stack.id,surveyName:stack.name,createdOn:stack.createdOn,groups:[]},[stack]);
         const eligible=source.questions.filter(isStackEligible);
         const available=eligible.some(question=>eligible.filter(other=>other.options?.length===question.options?.length).length>=2);
         return <tr key={stack.id}><td><button className={styles.sourceName} disabled={!available} onClick={()=>onSelectSurveyStack(stack)}>{stack.name}</button>{!available&&<p className={styles.hint}>At least two compatible mapped fields are required.</p>}</td><td>{source.waves.length}</td><td>{eligible.length}</td></tr>;
       })}
     </tbody></table>
   </div>:<AiDataSourceSelection initialFolderId="my-surveys" selectedSurveyId={selected[0]??null} selectedSurveyIds={selected} selectionMode={single?'single':'multiple'} excludedSurveyIds={excluded} onSelectSurvey={survey=>advanceOnSelect?onSave([survey]):toggle(survey.id)}/>}
 </StackDialog>;
}
