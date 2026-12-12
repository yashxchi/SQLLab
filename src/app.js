/* SQLLab by YASHXCHI — static, browser-only SQL practice environment.
   Engine: SQLite 3 compiled to WebAssembly (sql.js), plus a deliberately limited MySQL-learning compatibility layer.
   This is not the MySQL Server product. */
(() => {
  'use strict';
  const LEGACY_DB_KEY='sqllab-yashxchi-db-v2';
  const DB_PREFIX='sqllab-yashxchi-database:';
  const DB_LIST_KEY='sqllab-yashxchi-database-list';
  const ACTIVE_DB_KEY='sqllab-yashxchi-active-database';
  const STARTER=`-- SQLLab by YASHXCHI\n-- Your StudentDB sample database is ready.\n-- Edit this query and press Run (Ctrl + Enter).\n\nSELECT * FROM Employees;`;
  const examples=[
    ['Select all','SELECT * FROM Employees;'],
    ['Where',"SELECT Name, Salary FROM Employees WHERE Salary > 60000;"],
    ['Order by','SELECT * FROM Employees ORDER BY Salary DESC;'],
    ['Group by','SELECT Department, COUNT(*) AS TotalEmployees, AVG(Salary) AS AverageSalary FROM Employees GROUP BY Department;'],
    ['Join','SELECT e.Name, e.Department, d.Location\nFROM Employees e\nJOIN Departments d ON e.Department = d.DepartmentName;'],
    ['Union',"SELECT Name, 'Employee' AS Type FROM Employees\nUNION ALL\nSELECT Name, 'Student' AS Type FROM Students;"],
    ['Insert',"INSERT INTO Employees (Name, Age, Gender, Department, Salary)\nVALUES ('Your Name', 22, 'Male', 'IT', 45000);\n\nSELECT * FROM Employees ORDER BY EmployeeID DESC LIMIT 5;"],
    ['Update',"UPDATE Employees SET Salary = 70000 WHERE EmployeeID = 1;\nSELECT * FROM Employees WHERE EmployeeID = 1;"],
    ['Show tables','SHOW TABLES;'],['Describe','DESCRIBE Employees;']
  ];
  const seed=`
  CREATE TABLE Departments (DepartmentID INTEGER PRIMARY KEY,DepartmentName VARCHAR(80) NOT NULL,Location VARCHAR(80));
  CREATE TABLE Employees (EmployeeID INTEGER PRIMARY KEY AUTOINCREMENT,Name VARCHAR(100) NOT NULL,Age INTEGER,Gender VARCHAR(20),Department VARCHAR(80),Salary DECIMAL(10,2));
  CREATE TABLE Students (StudentID INTEGER PRIMARY KEY AUTOINCREMENT,Name VARCHAR(100) NOT NULL,Age INTEGER,Course VARCHAR(80),City VARCHAR(80));
  INSERT INTO Departments VALUES (1,'IT','Delhi'),(2,'HR','Noida'),(3,'Marketing','Gurugram'),(4,'Finance','Delhi'),(5,'Sales','Mumbai');
  INSERT INTO Employees (Name,Age,Gender,Department,Salary) VALUES
  ('Aarav Sharma',26,'Male','IT',65000),('Priya Verma',29,'Female','HR',58000),('Rohan Mehta',32,'Male','Marketing',72000),('Ananya Singh',24,'Female','IT',54000),('Kabir Khan',35,'Male','Finance',88000),('Isha Gupta',27,'Female','Sales',61000),('Arjun Patel',31,'Male','IT',79000),('Meera Joshi',28,'Female','Marketing',67000),('Vivaan Rao',25,'Male','HR',49000),('Sara Thomas',30,'Female','Finance',83000),('Dev Malhotra',33,'Male','Sales',75000),('Aditi Nair',23,'Female','IT',46000);
  INSERT INTO Students (Name,Age,Course,City) VALUES ('Rahul',19,'BCA','Delhi'),('Simran',20,'BCA','Noida'),('Karan',18,'BSc IT','Ghaziabad'),('Neha',21,'BCA','Delhi'),('Aditya',19,'MCA','Meerut'),('Pooja',20,'BSc CS','Noida'),('Mohit',22,'MCA','Gurugram'),('Riya',18,'BCA','Faridabad'),('Sahil',19,'BSc IT','Delhi'),('Tanya',21,'BCA','Jaipur');`;
  let db=null,editor=null,ready=false,busy=false,lastResults=[],lastReport=null,activeResult=0,outputTab='results',mobileTab='editor';
  let databaseNames=[],activeDatabase='StudentDB';
  const $=id=>document.getElementById(id);
  const idb=(mode,action)=>new Promise((resolve,reject)=>{const req=indexedDB.open('sqllab-storage',1);req.onupgradeneeded=()=>req.result.createObjectStore('db');req.onerror=()=>reject(req.error);req.onsuccess=()=>{const connection=req.result;const tx=connection.transaction('db',mode);const store=tx.objectStore('db');const op=action(store);op.onsuccess=()=>resolve(op.result);op.onerror=()=>reject(op.error);tx.oncomplete=()=>connection.close();tx.onerror=()=>{connection.close();reject(tx.error);};tx.onabort=()=>{connection.close();reject(tx.error||Error('Browser storage transaction aborted.'));};};});
  const loadValue=key=>idb('readonly',s=>s.get(key));
  const saveValue=(key,value)=>idb('readwrite',s=>s.put(value,key));
  const dbKey=name=>DB_PREFIX+name;
  const loadBytes=name=>loadValue(dbKey(name));
  const saveBytes=(name,bytes)=>saveValue(dbKey(name),bytes.slice().buffer);
  function registerFunctions(database){
    database.create_function('CONCAT',(...a)=>a.map(v=>v==null?'':String(v)).join(''));
    database.create_function('NOW',()=>new Date().toISOString().replace('T',' ').slice(0,19));
    database.create_function('CURDATE',()=>new Date().toISOString().slice(0,10));
    database.create_function('DATE_FORMAT',(value,format)=>{if(value==null)return null;const d=new Date(String(value).replace(' ','T'));if(Number.isNaN(d.getTime()))return String(value);const p=n=>String(n).padStart(2,'0');const map={'%Y':String(d.getFullYear()),'%y':String(d.getFullYear()).slice(-2),'%m':p(d.getMonth()+1),'%c':String(d.getMonth()+1),'%d':p(d.getDate()),'%e':String(d.getDate()),'%H':p(d.getHours()),'%h':p((d.getHours()%12)||12),'%i':p(d.getMinutes()),'%s':p(d.getSeconds()),'%M':d.toLocaleString('en',{month:'long'}),'%b':d.toLocaleString('en',{month:'short'}),'%W':d.toLocaleString('en',{weekday:'long'}),'%a':d.toLocaleString('en',{weekday:'short'})};return String(format||'%Y-%m-%d').replace(/%[YymcdeHhisMbWa]/g,t=>map[t]||t);});
    database.create_function('YEAR',v=>v?new Date(String(v).replace(' ','T')).getFullYear():null);
    database.create_function('MONTH',v=>v?new Date(String(v).replace(' ','T')).getMonth()+1:null);
    database.create_function('DAY',v=>v?new Date(String(v).replace(' ','T')).getDate():null);
    database.create_function('LCASE',v=>v==null?null:String(v).toLowerCase());database.create_function('UCASE',v=>v==null?null:String(v).toUpperCase());database.create_function('ISNULL',v=>v==null?1:0);database.create_function('DATABASE',()=>activeDatabase);
  }
  async function initDb(){
    if(!window.initSqlJs)throw Error('Could not load the SQL WebAssembly engine. Check your internet connection and refresh.');
    const SQL=await window.initSqlJs({locateFile:f=>`https://cdnjs.cloudflare.com/ajax/libs/sql.js/1.13.0/${f}`});window.SQLModule=SQL;
    const storedNames=await loadValue(DB_LIST_KEY);const legacy=await loadValue(LEGACY_DB_KEY);
    databaseNames=Array.isArray(storedNames)&&storedNames.length?storedNames.filter(validDbName):[];
    if(!databaseNames.length){databaseNames=['StudentDB'];if(legacy){await saveValue(dbKey('StudentDB'),legacy);}else{const initial=new SQL.Database();registerFunctions(initial);initial.exec(seed);await saveBytes('StudentDB',initial.export());initial.close();}await saveValue(DB_LIST_KEY,databaseNames);}
    activeDatabase=await loadValue(ACTIVE_DB_KEY);if(!databaseNames.includes(activeDatabase))activeDatabase=databaseNames.includes('StudentDB')?'StudentDB':databaseNames[0];
    await openDatabase(activeDatabase);await saveValue(ACTIVE_DB_KEY,activeDatabase);
  }
  function validDbName(name){return typeof name==='string'&&/^[A-Za-z_][A-Za-z0-9_$]{0,63}$/.test(name);}
  async function openDatabase(name){const SQL=window.SQLModule;const saved=await loadBytes(name);db=saved?new SQL.Database(new Uint8Array(saved)):new SQL.Database();registerFunctions(db);activeDatabase=name;await saveValue(ACTIVE_DB_KEY,name);updateDatabaseUI();}
  async function persist(){if(db)await saveBytes(activeDatabase,db.export());}
  async function switchDatabase(name){if(!databaseNames.includes(name))throw Error(`Unknown database '${name}'. Run SHOW DATABASES; to list available databases.`);if(name===activeDatabase)return;await persist();if(db)db.close();await openDatabase(name);renderSchema();lastResults=[];lastReport=null;window.sqlLabError='';renderResults();}
  async function createDatabase(name,ifNotExists=false){if(!validDbName(name))throw Error(`Invalid database name '${name}'. Use letters, numbers, underscore; the first character must be a letter or underscore.`);if(databaseNames.includes(name)){if(ifNotExists)return false;throw Error(`Database '${name}' already exists.`);}const fresh=new window.SQLModule.Database();registerFunctions(fresh);databaseNames.push(name);databaseNames.sort((a,b)=>a.localeCompare(b));await saveBytes(name,fresh.export());fresh.close();await saveValue(DB_LIST_KEY,databaseNames);updateDatabaseUI();return true;}
  async function dropDatabase(name,ifExists=false){if(!databaseNames.includes(name)){if(ifExists)return false;throw Error(`Unknown database '${name}'.`);}if(databaseNames.length===1)throw Error('You cannot drop the last database. Create another database first.');if(name===activeDatabase&&db){await persist();db.close();db=null;}databaseNames=databaseNames.filter(n=>n!==name);await idb('readwrite',s=>s.delete(dbKey(name)));await saveValue(DB_LIST_KEY,databaseNames);if(name===activeDatabase){const next=databaseNames.includes('StudentDB')?'StudentDB':databaseNames[0];await openDatabase(next);}updateDatabaseUI();renderSchema();return true;}
  function updateDatabaseUI(){const select=$('dbSelect');if(select){select.innerHTML=databaseNames.map(n=>`<option value="${esc(n)}">${esc(n)}</option>`).join('');select.value=activeDatabase;}const root=$('treeRootName');if(root)root.textContent=activeDatabase;const chip=$('dbChipName');if(chip)chip.textContent=activeDatabase;const connection=$('connectionDbName');if(connection)connection.textContent=activeDatabase;const editorDb=$('editorDbName');if(editorDb)editorDb.textContent=activeDatabase;}
  function splitStatements(text){const out=[];let cur='',quote='',line=false,block=false;for(let i=0;i<text.length;i++){const c=text[i],n=text[i+1];if(line){cur+=c;if(c==='\n')line=false;continue;}if(block){cur+=c;if(c==='*'&&n==='/'){cur+=n;i++;block=false;}continue;}if(!quote&&c==='-'&&n==='-'){cur+=c+n;i++;line=true;continue;}if(!quote&&c==='#'){cur+=c;line=true;continue;}if(!quote&&c==='/'&&n==='*'){cur+=c+n;i++;block=true;continue;}if(quote){cur+=c;if(c==='\\'&&i+1<text.length){cur+=text[++i];continue;}if(c===quote){if(text[i+1]===quote)cur+=text[++i];else quote='';}continue;}if(c==="'"||c==='"'||c==='`'){quote=c;cur+=c;continue;}if(c===';'){if(cur.trim())out.push(cur.trim());cur='';continue;}cur+=c;}if(cur.trim())out.push(cur.trim());return out;}
  function translate(raw){let s=raw.trim();s=s.replace(/(^|[,(\n])\s*([`\w]+)\s+(?:INT|INTEGER|BIGINT|SMALLINT|TINYINT)(?:\s*\(\s*\d+\s*\))?(?:\s+NOT\s+NULL)?\s+AUTO_INCREMENT(?:\s+PRIMARY\s+KEY)?/gim,'$1 $2 INTEGER PRIMARY KEY AUTOINCREMENT');s=s.replace(/\bAUTO_INCREMENT\b/gi,'AUTOINCREMENT').replace(/\bUNSIGNED\b/gi,'').replace(/\bZEROFILL\b/gi,'');s=s.replace(/^\s*TRUNCATE\s+TABLE\s+/i,'DELETE FROM ').replace(/^\s*RENAME\s+TABLE\s+([\w`]+)\s+TO\s+([\w`]+)\s*$/i,'ALTER TABLE $1 RENAME TO $2').replace(/^\s*INSERT\s+IGNORE\s+INTO\s+/i,'INSERT OR IGNORE INTO ');s=s.replace(/\b(INT|INTEGER|BIGINT|SMALLINT|TINYINT)\s*\(\s*\d+\s*\)/gi,'$1').replace(/\b(VARCHAR|CHAR|DECIMAL|NUMERIC)\s*\(\s*\d+\s*(?:,\s*\d+\s*)?\)/gi,'$1').replace(/\bDOUBLE\s*\(\s*\d+\s*(?:,\s*\d+\s*)?\)/gi,'DOUBLE');s=s.replace(/\bENGINE\s*=\s*\w+/gi,'').replace(/\bDEFAULT\s+CHARSET\s*=\s*\w+/gi,'').replace(/\bCHARSET\s*=\s*\w+/gi,'').replace(/\bCOLLATE\s*=\s*[\w_]+/gi,'').replace(/\s+ON\s+UPDATE\s+CURRENT_TIMESTAMP(?:\(\))?/gi,'').replace(/\bTINYINT\b/gi,'INTEGER').replace(/\bMEDIUMINT\b/gi,'INTEGER').replace(/\bDATETIME\b/gi,'TEXT').replace(/\bTIMESTAMP\b/gi,'TEXT');s=s.replace(/\bLIMIT\s+(\d+)\s*,\s*(\d+)\s*$/i,'LIMIT $2 OFFSET $1');return s;}
  function tables(database=db){const q=database.exec("SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%' ORDER BY name");return q[0]?.values.map(r=>String(r[0]))||[];}
  function metadata(raw){const s=raw.trim();if(/^SHOW\s+(?:DATABASES|SCHEMAS)$/i.test(s))return grid(['Database'],databaseNames.map(n=>[n]));const show=s.match(/^SHOW\s+(?:FULL\s+)?TABLES(?:\s+(?:FROM|IN)\s+`?([\w$]+)`?)?$/i);if(show){const name=show[1]||activeDatabase;if(!databaseNames.includes(name))throw Error(`Unknown database '${name}'.`);if(name===activeDatabase)return grid([`Tables_in_${name}`],tables().map(n=>[n]));return null;}const desc=s.match(/^(?:DESC|DESCRIBE)\s+`?([\w]+)`?$|^SHOW\s+COLUMNS\s+FROM\s+`?([\w]+)`?$/i);if(desc){const name=desc[1]||desc[2],q=db.exec(`PRAGMA table_info(${JSON.stringify(name)})`);if(!q.length)throw Error(`Table '${name}' doesn't exist`);return grid(['Field','Type','Key','Null','Default','Extra'],q[0].values.map(r=>[r[1],r[2],r[5]?'PRI':'',r[3]?'NO':'YES',r[4]??null,r[5]?'auto':'' ]));}const create=s.match(/^SHOW\s+CREATE\s+TABLE\s+`?([\w]+)`?$/i);if(create){const q=db.exec("SELECT sql FROM sqlite_master WHERE type='table' AND name="+JSON.stringify(create[1]));if(!q.length)throw Error(`Table '${create[1]}' doesn't exist`);return grid(['Table','Create Table'],[[create[1],q[0].values[0][0]]]);}if(/^SHOW\s+WARNINGS$/i.test(s))return grid(['Level','Code','Message'],[]);return null;}
  function grid(columns,rows){return {columns,rows,rowCount:rows.length,truncated:false};}
  async function runQuery(sql){const statements=splitStatements(sql);if(!statements.length)throw Error('Write a SQL statement before pressing Run.');const start=performance.now(),results=[],messages=[];for(const raw of statements){try{
      const command=raw.replace(/^(?:\s|--[^\n]*(?:\n|$)|#[^\n]*(?:\n|$)|\/\*[\s\S]*?\*\/)*/,'').trim();
      let m=command.match(/^CREATE\s+(?:DATABASE|SCHEMA)\s+(IF\s+NOT\s+EXISTS\s+)?`?([A-Za-z_][A-Za-z0-9_$]*)`?(?:\s+.*)?$/i);
      if(m){const made=await createDatabase(m[2],!!m[1]);messages.push(made?`Database '${m[2]}' created successfully.`:`Database '${m[2]}' already exists; no changes made.`);continue;}
      m=command.match(/^DROP\s+(?:DATABASE|SCHEMA)\s+(IF\s+EXISTS\s+)?`?([A-Za-z_][A-Za-z0-9_$]*)`?$/i);
      if(m){const dropped=await dropDatabase(m[2],!!m[1]);messages.push(dropped?`Database '${m[2]}' dropped successfully.`:`Database '${m[2]}' did not exist; no changes made.`);continue;}
      m=command.match(/^USE\s+`?([A-Za-z_][A-Za-z0-9_$]*)`?$/i);
      if(m){await switchDatabase(m[1]);results.push(grid(['Database'],[[activeDatabase]]));messages.push(`Database changed to '${activeDatabase}'.`);continue;}
      m=command.match(/^SHOW\s+(?:FULL\s+)?TABLES(?:\s+(?:FROM|IN)\s+`?([A-Za-z_][A-Za-z0-9_$]*)`?)?$/i);
      if(m&&m[1]&&m[1]!==activeDatabase){const target=m[1];if(!databaseNames.includes(target))throw Error(`Unknown database '${target}'.`);const bytes=await loadBytes(target);const temp=bytes?new window.SQLModule.Database(new Uint8Array(bytes)):new window.SQLModule.Database();const names=tables(temp);temp.close();results.push(grid([`Tables_in_${target}`],names.map(n=>[n])));messages.push(`Query OK. ${names.length} table(s) returned from '${target}'.`);continue;}
      const meta=metadata(command);if(meta){results.push(meta);messages.push(`Query OK. ${meta.rowCount} row(s) returned.`);continue;}
      const out=db.exec(translate(raw));if(out.length){out.forEach(r=>{const rows=r.values.slice(0,1000).map(row=>row.map(v=>v==null?null:(typeof v==='number'||typeof v==='string'?v:String(v))));results.push({columns:r.columns,rows,rowCount:r.values.length,truncated:r.values.length>1000});messages.push(`Query OK. ${r.values.length} row(s) returned.`);});}else messages.push(`Query OK. ${db.getRowsModified()} row(s) affected.`);
    }catch(e){throw Error(`${e.message}\n\nWhile executing: ${raw.slice(0,220)}`);}}
    await persist();return {results,messages,elapsedMs:Math.round((performance.now()-start)*100)/100,statements:statements.length};}
  async function execute(){if(!ready||busy)return;setBusy(true);setError('');$('runLabel').textContent='Running…';try{const report=await runQuery(editor.getValue());lastReport=report;lastResults=report.results;activeResult=Math.max(0,lastResults.length-1);renderSchema();renderResults();showTab('results');setMobileTab('output');}catch(e){setError(e.message||String(e));showTab('messages');setMobileTab('output');}finally{setBusy(false);$('runLabel').textContent='Run';}}
  function setBusy(v){busy=v;$('runBtn').disabled=v||!ready;$('resetBtn').disabled=v||!ready;if($('mobileRunBtn'))$('mobileRunBtn').disabled=v||!ready;}
  function setError(v){window.sqlLabError=v;}
  function esc(v){return String(v).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));}
  function renderSchema(){const names=tables();$('tableCount').textContent=names.length;updateDatabaseUI();$('schemaTree').innerHTML=names.map(name=>{const q=db.exec(`PRAGMA table_info(${JSON.stringify(name)})`),cols=q[0]?.values.map(r=>String(r[1]))||[];return `<div class="table-node"><button class="table-select" data-table="${esc(name)}">▤ <span>${esc(name)}</span></button><div class="column-list">${cols.map(c=>`<button data-column="${esc(c)}" data-parent="${esc(name)}"><span class="column-glyph">·</span>${esc(c)}</button>`).join('')}</div></div>`;}).join('');$('schemaTree').querySelectorAll('[data-table]').forEach(b=>b.addEventListener('click',()=>setSql(`SELECT * FROM ${b.dataset.table};`)));$('schemaTree').querySelectorAll('[data-column]').forEach(b=>b.addEventListener('click',()=>setSql(`SELECT ${b.dataset.column} FROM ${b.dataset.parent};`)));}
  function setSql(s){editor.setValue(s);editor.focus();setMobileTab('editor');}
  function showTab(tab){outputTab=tab;document.querySelectorAll('[data-output-tab]').forEach(b=>b.classList.toggle('active',b.dataset.outputTab===tab));renderResults();}
  function renderResults(){const content=$('outputContent');$('resultMeta').innerHTML='';$('exportBtn').hidden=true;if(outputTab==='messages'){if(window.sqlLabError){content.innerHTML=`<div class="messages-view"><span class="error-label">⚠ SQL ERROR</span><pre>${esc(window.sqlLabError)}</pre></div>`;}else{const msgs=lastReport?.messages||['Ready. Run a query to see execution messages.'];content.innerHTML=`<div class="messages-view"><span class="success-label">✓ EXECUTION LOG</span>${msgs.map((m,i)=>`<pre>[${String(i+1).padStart(2,'0')}] ${esc(m)}</pre>`).join('')}</div>`;}return;}
    if(window.sqlLabError){content.innerHTML=`<div class="messages-view"><span class="error-label">⚠ QUERY FAILED</span><pre>${esc(window.sqlLabError)}</pre></div>`;return;}
    if(!lastResults.length){$('mobileCount').textContent='';content.innerHTML=`<div class="empty-results"><div class="empty-symbol">▤</div><b>Query executed successfully</b><span>This statement did not return a result set.</span></div>`;if(lastReport)$('resultMeta').textContent=`${lastReport.elapsedMs} ms`;return;}
    const r=lastResults[activeResult];$('mobileCount').textContent=String(r.rowCount);$('resultMeta').innerHTML=`<b>${r.rowCount}</b> rows <i></i> ◷ ${lastReport.elapsedMs} ms`;$('exportBtn').hidden=false;
    const switcher=lastResults.length>1?`<div class="result-switcher">${lastResults.map((x,i)=>`<button data-result="${i}" class="${i===activeResult?'active':''}">Result ${i+1}<small>${x.rowCount} rows</small></button>`).join('')}</div>`:'';
    content.innerHTML=`${switcher}<div class="table-scroll"><table class="results-table"><thead><tr><th class="row-index">#</th>${r.columns.map(c=>`<th>${esc(c)}</th>`).join('')}</tr></thead><tbody>${r.rows.map((row,i)=>`<tr><td class="row-index">${i+1}</td>${row.map(v=>`<td>${v===null?'<span class="null-tag">NULL</span>':esc(v)}</td>`).join('')}</tr>`).join('')}</tbody></table>${r.truncated?'<div class="limit-note">Showing first 1,000 rows. Refine your query with LIMIT.</div>':''}</div>`;
    content.querySelectorAll('[data-result]').forEach(b=>b.addEventListener('click',()=>{activeResult=Number(b.dataset.result);renderResults();}));
  }
  function exportCsv(){const r=lastResults[activeResult];if(!r)return;const q=v=>'"'+String(v??'').replace(/"/g,'""')+'"';const csv=[r.columns.map(q).join(','),...r.rows.map(row=>row.map(q).join(','))].join('\r\n');const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([csv],{type:'text/csv'}));a.download='sqllab-results.csv';a.click();URL.revokeObjectURL(a.href);}
  function setMobileTab(tab){mobileTab=tab;document.querySelectorAll('[data-mobile-tab]').forEach(b=>b.classList.toggle('selected',b.dataset.mobileTab===tab));$('mainArea').classList.toggle('show-output',tab==='output');}
  async function reset(){const isStarter=activeDatabase==='StudentDB';if(!confirm(isStarter?'Reset StudentDB to the original sample data? All changes in this database will be lost.':`Clear all tables and data in '${activeDatabase}'? This cannot be undone.`))return;setBusy(true);try{const SQL=window.SQLModule;db.close();db=new SQL.Database();registerFunctions(db);if(isStarter)db.exec(seed);await persist();lastReport=null;lastResults=[];window.sqlLabError='';renderSchema();renderResults();showTab('results');}catch(e){setError(e.message);showTab('messages');}finally{setBusy(false);}}
  function registerSqlLanguage(){
    const languages=monaco.languages.getLanguages();
    if(!languages.some(x=>x.id==='sql'))monaco.languages.register({id:'sql',extensions:['.sql'],aliases:['SQL','sql']});
    monaco.languages.setMonarchTokensProvider('sql',{
      ignoreCase:true,
      tokenizer:{
        root:[
          [/--.*$/, 'comment'], [/#.*$/, 'comment'], [/\/\*/, {token:'comment', next:'@comment'}],
          [/'([^'\\]|\\.)*'/, 'string'], [/\"([^\"\\]|\\.)*\"/, 'string'],
          [/`[^`]*`/, 'identifier'],
          [/\b(select|from|where|and|or|not|null|is|in|between|like|as|distinct|insert|into|values|update|set|delete|create|database|schema|table|alter|drop|show|use|describe|desc|primary|key|foreign|references|unique|default|auto_increment|int|integer|bigint|smallint|tinyint|varchar|char|text|decimal|float|double|date|datetime|timestamp|join|inner|left|right|outer|on|group|by|having|order|asc|desc|limit|offset|union|all|case|when|then|else|end|count|sum|avg|min|max|index|view|if|exists|cascade|constraint)\b/, 'keyword'],
          [/\b(true|false)\b/, 'constant'], [/\b\d+(?:\.\d+)?\b/, 'number'],
          [/[a-zA-Z_][\w$]*/, 'identifier'], [/[;,.()]/, 'delimiter'], [/[*=<>!+\-/%]+/, 'operator']
        ],
        comment:[[/\*\//,{token:'comment',next:'@pop'}],[/./,'comment']]
      }
    });
  }
  function loadScript(src){return new Promise((resolve,reject)=>{const script=document.createElement('script');script.src=src;script.async=true;script.onload=resolve;script.onerror=()=>reject(Error(`Could not load ${src}`));document.head.appendChild(script);});}
  function loadStyle(href){return new Promise((resolve,reject)=>{const link=document.createElement('link');link.rel='stylesheet';link.href=href;link.onload=resolve;link.onerror=()=>reject(Error(`Could not load ${href}`));document.head.appendChild(link);});}
  async function initMonaco(){
    const mobile=window.matchMedia('(max-width: 760px), (pointer: coarse)').matches;
    if(mobile){initFallbackEditor();$('engineState').textContent='Fast mobile editor ready';return;}
    const base='https://cdn.jsdelivr.net/npm/monaco-editor@0.52.2/min';
    await Promise.all([loadStyle(`${base}/vs/editor/editor.main.css`),loadScript(`${base}/vs/loader.js`)]);
    if(!window.require)throw Error('Monaco loader did not initialize.');
    const vs=`${base}/vs`;
    window.MonacoEnvironment={getWorkerUrl:()=>`data:text/javascript;charset=utf-8,${encodeURIComponent(`importScripts('${vs}/base/worker/workerMain.js');`)}`};
    window.require.config({paths:{vs}});
    await new Promise((resolve,reject)=>{window.require(['vs/editor/editor.main'],()=>{try{
      registerSqlLanguage();
      editor=monaco.editor.create($('editor'),{value:STARTER,language:'sql',theme:'vs-dark',fontSize:14,minimap:{enabled:false},scrollBeyondLastLine:false,wordWrap:'on',automaticLayout:true,lineNumbers:'on',renderLineHighlight:'all',padding:{top:18,bottom:18},tabSize:4,insertSpaces:true,suggestOnTriggerCharacters:true,quickSuggestions:true,bracketPairColorization:{enabled:true},fontFamily:'DM Mono,Consolas,monospace',fontLigatures:true,overviewRulerBorder:false,hideCursorInOverviewRuler:true,scrollbar:{verticalScrollbarSize:8,horizontalScrollbarSize:8}});
      editor.addCommand(monaco.KeyMod.CtrlCmd|monaco.KeyCode.Enter,execute);
      editor.onDidChangeModelContent(()=>{$('lineInfo').textContent=`Ln ${editor.getPosition().lineNumber}, Col ${editor.getPosition().column}`;});
      monaco.languages.registerCompletionItemProvider('sql',{provideCompletionItems:()=>({suggestions:['SELECT','FROM','WHERE','INSERT INTO','UPDATE','DELETE FROM','CREATE TABLE','ALTER TABLE','DROP TABLE','JOIN','LEFT JOIN','RIGHT JOIN','GROUP BY','ORDER BY','HAVING','UNION ALL','LIMIT','CREATE DATABASE','DROP DATABASE','SHOW DATABASES','SHOW TABLES','USE','DESCRIBE'].map((label,i)=>({label,kind:monaco.languages.CompletionItemKind.Keyword,insertText:label,sortText:String(i).padStart(2,'0')}))})});resolve();
    }catch(error){reject(error);}},reject);});
  }
  function initFallbackEditor(){
    const host=$('editor');
    host.innerHTML='';
    const area=document.createElement('textarea');
    area.className='fallback-sql-editor';
    area.spellcheck=false;
    area.autocapitalize='off';area.autocomplete='off';area.autocorrect='off';area.enterKeyHint='enter';area.wrap='off';area.value=STARTER;
    area.setAttribute('aria-label','SQL query editor');area.setAttribute('inputmode','text');
    host.appendChild(area);
    editor={
      getValue:()=>area.value,
      setValue:value=>{area.value=value;area.dispatchEvent(new Event('input'));},
      focus:()=>area.focus(),
      addCommand:()=>{},
      onDidChangeModelContent:()=>{},
      getPosition:()=>({lineNumber:area.value.slice(0,area.selectionStart).split('\n').length,column:area.selectionStart-(area.value.lastIndexOf('\\n',area.selectionStart-1)+1)+1})
    };
    area.addEventListener('input',()=>{$('lineInfo').textContent=`Ln ${editor.getPosition().lineNumber}, Col ${editor.getPosition().column}`;});
    area.addEventListener('keydown',event=>{if((event.ctrlKey||event.metaKey)&&event.key==='Enter'){event.preventDefault();execute();return;}if(event.key==='Tab'){event.preventDefault();const a=area.selectionStart,b=area.selectionEnd;area.setRangeText('    ',a,b,'end');area.dispatchEvent(new Event('input'));}});
    $('engineState').textContent='Database ready · basic editor fallback';
  }
  function bind(){examples.slice(0,6).forEach(([label,sql])=>{const b=document.createElement('button');b.textContent=label;b.onclick=()=>setSql(sql);$('exampleChips').appendChild(b);});$('runBtn').onclick=execute;if($('mobileRunBtn'))$('mobileRunBtn').onclick=execute;if($('mobileClearBtn'))$('mobileClearBtn').onclick=()=>$('clearBtn').click();$('newDbBtn').onclick=async()=>{const name=prompt('New database name (letters, numbers and underscore):');if(!name)return;try{await createDatabase(name.trim());await switchDatabase(name.trim());renderSchema();setError('');lastReport={messages:[`Database '${name.trim()}' created and selected.`],elapsedMs:0};showTab('messages');}catch(e){setError(e.message);showTab('messages');}};$('dbSelect').onchange=async e=>{try{await switchDatabase(e.target.value);$('engineState').textContent=`Using ${activeDatabase}`;}catch(err){setError(err.message);showTab('messages');}};$('clearBtn').onclick=()=>setSql('');$('exampleBtn').onclick=()=>setSql(STARTER);$('resetBtn').onclick=reset;$('exportBtn').onclick=exportCsv;$('dismissNotice').onclick=()=>$('engineNotice').remove();$('mobileExplorerToggle').onclick=()=>$('explorer').classList.toggle('mobile-open');$('closeExplorer').onclick=()=>$('explorer').classList.remove('mobile-open');$('treeToggle').onclick=()=>{$('treeBody').hidden=!$('treeBody').hidden;$('treeChevron').textContent=$('treeBody').hidden?'›':'⌄';};$('tryShowTables').onclick=()=>setSql('SHOW TABLES;');document.querySelectorAll('[data-output-tab]').forEach(b=>b.onclick=()=>showTab(b.dataset.outputTab));document.querySelectorAll('[data-mobile-tab]').forEach(b=>b.onclick=()=>setMobileTab(b.dataset.mobileTab));}
  async function start(){bind();try{const editorTask=initMonaco().catch(editorError=>{console.error('Editor initialization failed; using built-in editor.',editorError);if(!editor)initFallbackEditor();$('engineState').textContent='Fast editor ready';});await initDb();await editorTask;renderSchema();ready=true;setBusy(false);if(!$('engineState').textContent.includes('editor'))$('engineState').textContent='Local database ready';$('footerState').textContent='Ready';}catch(e){$('engineState').textContent='Engine load failed';$('footerState').textContent='Offline / load error';$('outputContent').innerHTML=`<div class="messages-view"><span class="error-label">⚠ STARTUP ERROR</span><pre>${esc(e.message||String(e))}</pre><pre>Check your internet connection and reload. SQLLab downloads the SQL WebAssembly engine from a public CDN.</pre></div>`;}}
  start();
})();
