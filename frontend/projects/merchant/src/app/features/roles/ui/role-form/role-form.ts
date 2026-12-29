import { Component,computed,effect,input,output,signal } from '@angular/core';
import { FormControl,FormGroup,ReactiveFormsModule,Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { RoleRequest } from '../../data-access/roles.api';
import { editablePermissions,groupPermissions,ROLE_NAME,validRoleRequest } from '../../data-access/role-policy';

@Component({selector:'payrail-role-form',imports:[ReactiveFormsModule,MatButtonModule,MatCheckboxModule,MatFormFieldModule,MatInputModule],templateUrl:'./role-form.html',styleUrl:'./role-form.scss'})
export class RoleForm {
  readonly catalog=input.required<readonly string[]>();
  readonly initial=input<RoleRequest|null>(null);
  readonly busy=input(false);
  readonly submitLabel=input('Save role');
  readonly saved=output<RoleRequest>();
  readonly name=new FormControl('',{nonNullable:true,validators:[Validators.required,Validators.pattern(ROLE_NAME)]});
  readonly form=new FormGroup({name:this.name});
  readonly selected=signal<string[]>([]);
  readonly groups=computed(()=>groupPermissions(editablePermissions(this.catalog())));
  readonly error=signal('');
  constructor(){effect(()=>{const initial=this.initial();this.name.reset(initial?.name??'');this.selected.set([...(initial?.permissions??[])]);this.error.set('');});}
  select(code:string,checked:boolean){
    if(this.busy()||!editablePermissions(this.catalog()).includes(code))return;
    this.selected.update(current=>checked?[...new Set([...current,code])]:current.filter(value=>value!==code));
  }
  submit(){
    if(this.busy())return;
    this.name.markAsTouched();this.error.set('');
    const request={name:this.name.value,permissions:[...this.selected()].sort()};
    if(!validRoleRequest(request,this.catalog())){this.error.set('Use a valid uppercase role name and select at least one allowed permission.');return;}
    this.saved.emit(request);
  }
}
