import { Component, computed, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';

const SCENARIOS=[
  {id:'pending',label:'Pending',icon:'schedule',title:'Awaiting a result',description:'The record exists but its final outcome has not yet been determined.',detail:'A pending record should be displayed without suggesting that it is complete.'},
  {id:'success',label:'Successful',icon:'check_circle',title:'Sample record completed',description:'The fictional record reached a successful final state.',detail:'A completed sample shows how a system might record and display a successful outcome.'},
  {id:'failed',label:'Failed',icon:'cancel',title:'Sample record unsuccessful',description:'The fictional record reached an unsuccessful final state.',detail:'Clear status messages help explain a failure without exposing sensitive details.'},
] as const;
type ScenarioId=(typeof SCENARIOS)[number]['id'];
@Component({selector:'payrail-how-to-use',imports:[RouterLink,MatIconModule],templateUrl:'./how-to-use.html',styleUrl:'./how-to-use.scss'})
export class HowToUse {
  readonly scenarios=SCENARIOS;
  readonly selected=signal<ScenarioId>('pending');
  readonly resultVisible=signal(false);
  readonly result=computed(()=>SCENARIOS.find(item=>item.id===this.selected())!);
  select(id:ScenarioId){this.selected.set(id);this.resultVisible.set(false);}
  reset(){this.select('pending');}
}
