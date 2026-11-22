import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';

test('edit user loader has its imported helpers and loads user, groups and scope',async()=>{
 const source=await readFile(new URL('../src/pages/datos/usuarios/edit.js',import.meta.url),'utf8');
 const helpersSource=(await readFile(new URL('../src/constants/accessCapabilities.js',import.meta.url),'utf8'))
  .replaceAll('./capabilityCatalog.mjs',new URL('../src/constants/capabilityCatalog.mjs',import.meta.url).href);
 const helpers=await import('data:text/javascript,'+encodeURIComponent(helpersSource));
 const imports=source.match(/import \{([^}]+)\} from "@\/constants\/accessCapabilities"/)[1].split(',').map(n=>n.trim());
 const body=source.split('    const fetchUserData = async () => {')[1].split('\n    const validateForm')[0].replace(/;\s*$/,'');
 const calls=[];
 const axios={get:async(url)=>({data:url.includes('user-access')?{results:[{revision:2,allowed_studios:[20],can_view_money:true}]}:{id:8,email:'existing@example.test',groups:[3]}})};
 const load=new Function(...imports,'axios','id','backendUrl','authHeaders','setIsSuperuser','setProfileRevision','setEffectiveAccess','return async()=>{'+body);
 const result=await load(...imports.map(n=>helpers[n]),axios,8,'http://local',{},value=>calls.push(value),value=>calls.push(value),()=>{})();
 assert.equal(result.email,'existing@example.test');assert.deepEqual(result.groups,[3]);
 assert.deepEqual(result.allowed_studios,[20]);assert.equal(calls[1],2);
 assert.ok(!source.includes('...capabilityFormFields(t)'));
});
