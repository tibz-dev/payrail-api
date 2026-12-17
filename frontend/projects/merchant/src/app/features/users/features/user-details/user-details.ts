import { Component,inject } from '@angular/core';
import { ActivatedRoute,RouterLink } from '@angular/router';
import { toSignal } from '@angular/core/rxjs-interop';
import { switchMap,combineLatest,BehaviorSubject } from 'rxjs';
import { FeedbackState } from 'shared-ui';
import { UserDetailsStore } from '../../data-access/user-details.store';
@Component({selector:'payrail-user-details',imports:[RouterLink,FeedbackState],providers:[UserDetailsStore],templateUrl:'./user-details.html',styleUrl:'./user-details.scss'})
export class UserDetailsPage {
 private readonly store=inject(UserDetailsStore);
 private readonly refresh=new BehaviorSubject(0);
 readonly state=toSignal(combineLatest([inject(ActivatedRoute).paramMap,this.refresh]).pipe(switchMap(([params])=>this.store.load(params.get('id')??''))),{initialValue:{item:null,loading:true,error:false}});
 retry(){this.refresh.next(this.refresh.value+1);}
}
