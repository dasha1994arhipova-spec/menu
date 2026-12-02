'use strict';
const main = document.querySelector('main');
const dialog = document.querySelector('dialog');
const key = 'family-week-menu.v1';
const days = ['Понедельник','Вторник','Среда','Четверг','Пятница','Суббота','Воскресенье'];
const slots = ['Завтрак','Обед','Ужин','Перекус'];
// Порции, цены и время — бытовые ориентиры для планирования.
const questions = [
  ['Для кого готовим?', ['Для одного','Для двоих','Для троих','Для четверых','Для пятерых','Для шестерых']],
  ['Какие приёмы пищи включить?', slots, true],
  ['Какие блюда вам ближе?', ['Любые','С крупами','С овощами','С фруктами']],
  ['Какие продукты исключить?', ['Грибы','Помидоры','Яблоки'], true],
  ['Сколько времени есть в будни?', ['До 25 минут','До 35 минут','До 50 минут']],
  ['Как часто хочется готовить?', ['Каждый день','Одно меню на два дня']],
  ['Какой бюджет на неделю?', ['До 2 500 ₽','До 5 000 ₽','До 8 000 ₽','Без ограничения']]
];
const budgets = [2500,5000,8000,Infinity];
const defaultAnswers = [1,[0,1,2],0,[],1,0,1,0];
const copy = value => JSON.parse(JSON.stringify(value));
function iso(date){return [date.getFullYear(),String(date.getMonth()+1).padStart(2,'0'),String(date.getDate()).padStart(2,'0')].join('-')}
function dateAt(id, n=0){const d=new Date(id+'T12:00:00');d.setDate(d.getDate()+n);return d}
function monday(){const d=new Date();d.setDate(d.getDate()-(d.getDay()+6)%7);return iso(d)}
const fresh = () => ({version:1,theme:'rose',answers:null,current:monday(),weeks:{},draft:null});
function warn(message){const box=document.querySelector('#warning');box.textContent=message;box.hidden=false}
function validAnswers(a){return Array.isArray(a)&&(a.length===7||(a.length===8&&Number.isInteger(a[7])&&a[7]>=0&&a[7]<=a[0]+1))&&questions.every((q,i)=>{const valid=n=>Number.isInteger(n)&&n>=0&&n<(i===1?slots.length:q[1].length);return q[2]?Array.isArray(a[i])&&a[i].every(valid)&&(i!==1||a[i].length>0):valid(a[i])})}
function validState(s){
 return s?.version===1 && ['rose','green'].includes(s.theme) && /^\d{4}-\d{2}-\d{2}$/.test(s.current) && Number.isFinite(+dateAt(s.current)) && (!s.answers||validAnswers(s.answers)) && s.weeks && typeof s.weeks==='object' && Object.values(s.weeks).every(w=>validAnswers(w.a)&&typeof w.note==='string'&&w.checked&&typeof w.checked==='object'&&Array.isArray(w.plan)&&w.plan.length===7&&w.plan.every(day=>Array.isArray(day)&&day.length===w.a[1].length&&day.every((id,i)=>id===null||(Number.isInteger(id)&&dishes[id]?.[1]===w.a[1][i])))) && (!s.draft||(validAnswers(s.draft.a)&&Number.isInteger(s.draft.step)&&s.draft.step>=0&&s.draft.step<7))
}
let state=fresh();
try{const raw=localStorage.getItem(key);if(raw){const saved=JSON.parse(raw);if(!validState(saved))throw Error();state=saved}}catch{warn('Не удалось прочитать сохранённые данные. Сейчас доступны начальные настройки.')}
function save(){try{localStorage.setItem(key,JSON.stringify(state))}catch{warn('Браузер не сохранил изменения. До закрытия страницы можно скачать экспорт JSON.')}}
function choices(a,slot,day,p){
 if(p){
   const allergens=[...(p.allergy==='yes'?[...p.allergens,...p.nuts]:[]),...(p.manualType==='allergen'?p.manual:[])];
   const forbidden=[...p.excluded,...p.manual,...allergens].map(x=>aliases[x]||x);
   if(forbidden.includes('Вода'))return [];
   const minutes=(day<5?p.weekday:p.weekend)||Infinity;
   return dishes.map((_,i)=>i).filter(i=>{
     const dish=dishes[i];
     // У импортных карточек ещё нет полной проверки аллергенов, исключений и техники.
     if(importedByDish.has(i)&&(forbidden.length||p.equipment.length))return false;
     const requires=[7,12,13,14].includes(i)?'Духовка':[16,17].includes(i)?null:'Плита';
     return dish[1]===slot&&dish[2]<=minutes&&(!requires||!p.equipment.length||p.equipment.includes(requires))&&
       !Object.keys(dish[5]).some(product=>forbidden.includes(product)||(ingredientAllergens[product]||[]).some(tag=>forbidden.includes(tag)));
   });
 }
 return dishes.map((_,i)=>i).filter(i=>{const d=dishes[i];return (!a[3].length||!importedByDish.has(i))&&d[1]===slot&&(day>=5||d[2]<=[25,35,50][a[4]])&&!a[3].some(x=>Object.hasOwn(d[5],['Шампиньоны','Помидоры','Яблоки'][x]))})
}
const money = amount => Math.round(amount).toLocaleString('ru-RU')+' ₽';
function basketLine(product, need){
 const pack=packs[product];
 if(!pack)return {need,buy:need,cost:need*products[product][1]};
 const count=Math.ceil(need/pack[0]-1e-10);
 return {need,buy:count*pack[0],count,cost:count*pack[1]};
}
function ingredients(ids,count){
 const totals={};
 for(const id of ids){
   if(id===null)continue;
   for(const [product,amount] of Object.entries(dishes[id][5])){
     totals[product]=(totals[product]||0)+amount*count;
   }
 }
 return totals;
}
function basketCost(plan,count){
 return Object.entries(ingredients(plan.flat(),count)).reduce((total,[product,need])=>total+basketLine(product,need).cost,0);
}
function budgetQuality(plan,p,season){
 const ids=plan.flat().filter(id=>id!==null);
 const unique=new Set(ids);
 const cuisines=new Set(ids.map(dishCuisine).filter(cuisine=>cuisine!=='Без указания'));
 const proteins=new Set(ids.map(id=>proteinTags[id]).filter(Boolean));
 const preferences=ids.reduce((score,id)=>score+(foodTags[id]||[]).filter(tag=>p.foods.includes(tag)).length+
   2*Number(p.cuisines.includes(dishCuisine(id)))+.1*Number(dishes[id][4].includes(season)),0);
 return unique.size*12+cuisines.size*10+proteins.size*14+preferences;
}
function buildWeek(a,p){
 const plan=Array.from({length:7},()=>a[1].map(()=>null));
 const working=p||profileFromLegacy(a);
 const count=portions({a,profile:p});
 const cap=limit({a,profile:p});
 const season=Math.floor(((dateAt(state.current).getMonth()+1)%12)/3);
 const economical=working.budgetMode==='save';
 const tasks=[];
 for(let day=0;day<7;day++){
   if(working.off.includes(days[day]))continue;
   a[1].forEach((slot,index)=>{
     const candidates=choices(a,slot,day,p);
     const repeat=working.frequency==='pair'&&day%2===1||working.frequency==='mixed'&&[1,4].includes(day);
     const previous=repeat?tasks.find(task=>task.days.includes(day-1)&&task.index===index):null;
     const common=previous?.candidates.filter(id=>candidates.includes(id));
     if(common?.length){
       previous.days.push(day);
       previous.candidates=common;
     }else if(candidates.length){tasks.push({days:[day],index,candidates})}
   });
 }
 function write(task,id){task.days.forEach(day=>{plan[day][task.index]=id})}
 // Сначала резервируем блюда по минимальной добавочной стоимости корзины.
 for(const task of tasks){
   let cheapest=null, lowest=Infinity;
   for(const id of task.candidates){
     write(task,id);
     const total=basketCost(plan,count);
     if(total<lowest&&total<=cap+1e-7){cheapest=id;lowest=total}
   }
   write(task,cheapest);
 }
 // Затем проверяем замены с учётом общей суммы, включая уже купленные упаковки.
 for(let pass=0;pass<3;pass++){
   for(const task of tasks){
     const original=plan[task.days[0]][task.index];
     let best=original,bestCost=basketCost(plan,count),bestQuality=budgetQuality(plan,working,season);
     for(const id of task.candidates){
       write(task,id);
       const cost=basketCost(plan,count);
       if(cost>cap+1e-7)continue;
       const quality=budgetQuality(plan,working,season);
       const better=economical ? cost<bestCost-1e-7||(Math.abs(cost-bestCost)<1e-7&&quality>bestQuality)
         : quality>bestQuality||(quality===bestQuality&&cost<bestCost-1e-7);
       if(best===null||better){best=id;bestCost=cost;bestQuality=quality}
     }
     write(task,best);
   }
 }
 return {a:copy(a),...(p?{profile:copy(p)}:{}),plan,note:'',checked:{}};
}
function replacementOptions(w,day,index){
 const current=w.plan[day][index];
 const plan=w.plan.map(row=>[...row]);
 const count=portions(w), currentCost=basketCost(plan,count);
 const p=w.profile||profileFromLegacy(w.a);
 const season=Math.floor(((dateAt(state.current).getMonth()+1)%12)/3);
 const baseline=budgetQuality(plan,p,season);
 return choices(w.a,w.a[1][index],day,w.profile).filter(id=>id!==current).map(id=>{
   plan[day][index]=id;
   const total=basketCost(plan,count);
   return {id,day,index,total,delta:total-currentCost,gain:budgetQuality(plan,p,season)-baseline};
 }).filter(option=>option.total<=limit(w)+1e-7||currentCost>limit(w)&&option.delta<0)
 .sort((a,b)=>b.gain-a.gain||a.total-b.total);
}
function week(){if(!state.weeks[state.current]){state.weeks[state.current]=buildWeek(state.answers||defaultAnswers,state.profile);save()}return state.weeks[state.current]}
const labelDate=(n=0)=>dateAt(state.current,n).toLocaleDateString('ru-RU',{day:'numeric',month:'long'});
const span=()=>labelDate()+' — '+labelDate(6)+', '+dateAt(state.current,6).getFullYear();
function quantities(day){const w=week();return ingredients(w.plan[day],portions(w))}
const img=(id,alt='')=>pictures[id]?'<img src="'+pictures[id]+'" alt="'+escapeHtml(alt)+'">':'';
function btn(text,action,attrs=''){return '<button data-act="'+action+'" '+attrs+'>'+text+'</button>'}
let page='home', shopDay=-1, recipeDay=0;
function go(next){page=next;if(page==='quiz'&&!state.draft){state.draft={step:0,a:copy(state.answers||defaultAnswers)};save()}if(page==='quiz'&&!state.draft.profile){state.draft.profile=copy(state.profile||profileFromLegacy(state.draft.a));save()}render();main.focus();window.scrollTo(0,0)}
function navigation(){return '<div class="actions">'+btn('Предыдущая неделя','week','data-n="-1"')+btn('Следующая неделя','week','data-n="1"')+'</div>'}
function home(){
 const links=[['menu','Выбрать блюда','Посмотреть меню и заменить блюдо','<path d="M5 3v6m3-6v6M2 3v6q3 5 6 0M5 12v10M18 22V3q-7 6-4 12h4"/>'],['shop','Список продуктов','Покупки на неделю и на каждый день','<path d="m3 9 2 11h14l2-11zM7 9l4-6m6 6-4-6M8 12v5m4-5v5m4-5v5"/>']];
 return '<section class="hero"><article><span class="kicker">Семейное меню</span><h1>Что приготовим на этой неделе?</h1><p>Добро пожаловать! Выберите любимые блюда семьи — мы соберём меню и посчитаем продукты для покупок.</p>'+btn('Составить меню','quiz','class="primary"')+'</article>'+img(6,'Паста с томатами на светлой керамической тарелке')+'</section><div class="tiles">'+links.map(([p,t,s,icon])=>'<button class="tile" data-page="'+p+'"><span class="icon"><svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round">'+icon+'</svg></span><span><b>'+t+'</b><small>'+s+'</small></span></button>').join('')+'</div>'
}
const quizTitles = [
 'Для кого готовим?', 'На какие приёмы пищи составить меню?', 'Что любит ваша семья?',
 'Какие аллергены и продукты исключить?', 'Как вам удобно готовить в течение недели?',
 'На какой бюджет ориентироваться?', 'Что ещё учесть в меню?'
];
const quizHints = [
 'В субботу на ужин придут двое гостей.', 'В будни обедаем вне дома.',
 'Любим вьетнамскую кухню и супы-пюре.', 'Например, киви. Укажите, аллерген это или обычное исключение.',
 'В пятницу есть только 15 минут.', 'Рис и гречка уже есть дома.',
 'Два ужина должны подходить для разогрева на следующий день.'
];
const cuisineOptions = ['Русская','Украинская','Грузинская','Армянская','Узбекская','Турецкая','Итальянская','Греческая','Французская','Испанская','Португальская','Индийская','Китайская','Японская','Корейская','Вьетнамская','Тайская','Мексиканская','Ливанская','Марокканская','Готовы пробовать разное'];
const foodOptions = ['Курица','Индейка','Говядина','Свинина','Баранина','Рыба','Морепродукты','Яйца','Молочные продукты','Бобовые','Овощи','Крупы','Фрукты','Паста','Супы','Салаты','Запеканки'];
const allergenOptions = ['Молоко','Яйца','Пшеница','Злаки с глютеном','Арахис','Орехи','Соя','Рыба','Ракообразные','Моллюски','Кунжут','Горчица','Сельдерей','Люпин','Сульфиты'];
const nutOptions = ['Миндаль','Фундук','Грецкие орехи','Кешью','Пекан','Бразильские орехи','Фисташки','Макадамия'];
const ingredientAllergens = {
 'Мука':['Пшеница','Злаки с глютеном'], 'Макароны':['Пшеница','Злаки с глютеном','Яйца'],
 'Овсяные хлопья':['Злаки с глютеном'], 'Булгур':['Пшеница','Злаки с глютеном'],
 'Филе лосося':['Рыба'], 'Филе трески':['Рыба'], 'Йогурт натуральный':['Молоко'], 'Масло растительное':['Соя','Арахис','Кунжут','Орехи',...nutOptions]
};
const foodTags = [['Крупы','Фрукты'],['Крупы','Фрукты'],['Овощи'],['Бобовые','Овощи','Супы'],['Овощи','Супы'],['Крупы','Овощи','Супы'],['Паста','Овощи'],['Овощи'],['Крупы','Овощи'],['Курица','Супы'],['Говядина','Бобовые'],['Индейка','Крупы'],['Свинина','Овощи'],['Рыба','Овощи'],['Рыба','Овощи'],['Курица','Крупы'],['Молочные продукты','Фрукты'],['Бобовые','Салаты']];
const cuisineTags = ['','Русская','','','','','Итальянская','','','Русская','Мексиканская','Турецкая','Греческая','Итальянская','Португальская','Японская','','Испанская'];
const proteinTags = {9:'Курица',10:'Говядина',11:'Индейка',12:'Свинина',13:'Лосось',14:'Треска',15:'Курица'};
const timeOptions = {'15':'До 15 минут','30':'До 30 минут','45':'До 45 минут','60':'До 60 минут','0':'Без ограничения'};
const normalize = value => value.trim().toLocaleLowerCase('ru').replaceAll('ё','е');
const exclusions = [...Object.keys(products),'Вода','Грибы','Растительное масло','Яблоко','Груша','Томаты','Лосось','Треска','Киви',...allergenOptions,...nutOptions];
const lookup = new Map(exclusions.map(value=>[normalize(value),value]));
const aliases = {'Грибы':'Шампиньоны','Растительное масло':'Масло растительное','Яблоко':'Яблоки','Груша':'Груши','Томаты':'Помидоры','Молочные продукты':'Молоко','Лосось':'Филе лосося','Треска':'Филе трески','Мясо птицы':'Куриное филе'};
const escapeHtml = value => String(value).replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
const dishCuisine=id=>importedByDish.get(id)?.cuisine||cuisineTags[id]||'Без указания';
const catalogue=[
 ...dishes.slice(0,baseDishCount).map((d,id)=>({id:'core:'+id,title:d[0],cuisine:dishCuisine(id),language:'ru',minutes:d[2],search:Object.keys(d[5]).join(' ')})),
 ...worldRecipes.filter(recipe=>recipe.title!=='Драники')
];
const catalogueById=new Map(catalogue.map(recipe=>[recipe.id,recipe]));
const cuisineList=rows=>[...new Set(rows.map(row=>row.cuisine))].sort((a,b)=>a.localeCompare(b,'ru'));
function cuisineSelect(cuisines){
 return '<option value="">Все кухни</option>'+cuisines.map(cuisine=>'<option>'+escapeHtml(cuisine)+'</option>').join('');
}
const formatQuantity=value=>Number(value).toLocaleString('ru-RU',{maximumFractionDigits:2});
function displayAmount(value,unit){
 return value===null?(unit==='по вкусу'?'по вкусу':'количество не указано'):formatQuantity(value)+' '+escapeHtml(unit);
}
function recipeCredit(){
 return '<p class="recipe-credit">Источник: <a href="https://theunitools.com/en/data" target="_blank" rel="noopener">UniTools</a> · <a href="https://creativecommons.org/licenses/by-sa/4.0/" target="_blank" rel="noopener">CC BY-SA 4.0</a>. Карточка адаптирована для каталога.</p>';
}
function worldCard(recipe){
 return '<p>'+escapeHtml(recipe.cuisine)+' · '+recipe.servings+' порц. · '+recipe.minutes+' мин'+'</p>'+
 '<h3>Ингредиенты</h3><ul>'+recipe.ingredients.map(([name,amount,unit])=>'<li>'+escapeHtml(name)+' — '+displayAmount(amount,unit)+'</li>').join('')+'</ul>'+
 '<h3>Приготовление</h3><ol>'+recipe.steps.map(step=>'<li>'+escapeHtml(step)+'</li>').join('')+'</ol>'+recipeCredit();
}
function recipeContent(id,servings){
 const dish=dishes[id], imported=importedByDish.get(id);
 if(imported)return '<p>Недельная корзина рассчитана на '+servings+' порц. Ниже приведён рецепт как в источнике.</p>'+worldCard(imported);
 return img(id,dish[0])+'<p>Порций — '+servings+' · '+dish[2]+' мин</p><ul>'+Object.entries(dish[5]).map(([k,v])=>'<li>'+k+' — '+formatQuantity(v*servings)+' '+products[k][0]+'</li>').join('')+'</ul><h3>Приготовление</h3><p>'+dish[6]+'</p>';
}
function catalog(){
 return '<h1>Каталог рецептов</h1><p>Ищите по названию, ингредиенту или кухне. Чтобы подобрать блюдо с учётом бюджета и анкеты, откройте «Заменить» в меню.</p>'+
 '<div class="recipe-filters"><label>Поиск<input type="search" id="catalog-search" placeholder="Например, креветки"></label>'+
 '<label>Кухня<select id="catalog-cuisine">'+cuisineSelect(cuisineList(catalogue))+'</select></label></div>'+
 '<p>Каталог открыт для просмотра. В меню и заменах доступны блюда, для которых можно рассчитать корзину по вашей анкете.</p>'+
 '<p id="catalog-count" aria-live="polite"></p><div id="catalog-list" class="grid"></div><div id="catalog-more" class="actions"></div>';
}
let catalogShown=30;
function renderCatalogList(){
 const q=normalize(document.querySelector('#catalog-search').value);
 const kitchen=document.querySelector('#catalog-cuisine').value;
 const rows=catalogue.filter(recipe=>(!kitchen||recipe.cuisine===kitchen)&&
   (!q||normalize([recipe.title,recipe.search,recipe.cuisine,...(recipe.ingredients||[]).map(i=>i[0])].join(' ')).includes(q)));
 document.querySelector('#catalog-count').textContent='Найдено: '+rows.length+' из '+catalogue.length;
 document.querySelector('#catalog-list').innerHTML=rows.slice(0,catalogShown).map(recipe=>
   '<button class="tile catalog-tile" data-act="catalog-recipe" data-ref="'+escapeHtml(recipe.id)+'"><span><b>'+escapeHtml(recipe.title)+'</b><small>'+
   escapeHtml(recipe.cuisine)+' · '+recipe.minutes+' мин'+'</small></span></button>').join('')||'<p>По заданным условиям ничего не найдено.</p>';
 document.querySelector('#catalog-more').innerHTML=rows.length>catalogShown?btn('Показать ещё','catalog-more'):'';
}
let replacementPicker=null;
function openReplacement(w,day,index){
 const options=replacementOptions(w,day,index);
 const filters=replacementPicker?.day===day&&replacementPicker.index===index?replacementPicker.filters:{};
 replacementPicker={day,index,options,filters};
 modal('Заменить блюдо','<p>'+days[day]+' · '+slots[w.a[1][index]]+'</p>'+
 '<div class="recipe-filters"><label>Поиск<input type="search" id="replace-search" placeholder="Название или ингредиент"></label>'+
 '<label>Кухня<select id="replace-cuisine">'+cuisineSelect(cuisineList(options.map(x=>({cuisine:dishCuisine(x.id)}))))+'</select></label>'+
 '<label>Время<select id="replace-time"><option value="">Любое подходящее</option><option value="15">До 15 минут</option><option value="30">До 30 минут</option><option value="45">До 45 минут</option><option value="60">До 60 минут</option></select></label>'+
 '<label>Цена корзины, ₽<input type="number" id="replace-price" min="0" placeholder="Любая в пределах лимита"></label>'+
 '<label>Сортировка<select id="replace-sort"><option value="variety">По разнообразию</option><option value="price">Сначала дешевле</option><option value="time">Сначала быстрее</option></select></label></div>'+
 '<p id="replace-count" aria-live="polite"></p><div id="replace-list"></div>');
 for(const [key,value] of Object.entries(filters))document.querySelector('#replace-'+key).value=value;
 renderReplacementList();
}
function renderReplacementList(){
 const get=id=>document.querySelector('#replace-'+id).value;
 const q=normalize(get('search')),cuisine=get('cuisine'),time=Number(get('time')),price=get('price'),sort=get('sort');
 replacementPicker.filters={search:get('search'),cuisine,time:get('time'),price,sort};
 const rows=replacementPicker.options.filter(({id,total})=>{
   const recipe=dishes[id];
   return (!q||normalize([recipe[0],...Object.keys(recipe[5])].join(' ')).includes(q))&&(!cuisine||dishCuisine(id)===cuisine)&&(!time||recipe[2]<=time)&&(price===''||Math.round(total)<=Number(price));
 });
 if(sort==='price')rows.sort((a,b)=>a.total-b.total);
 if(sort==='time')rows.sort((a,b)=>dishes[a.id][2]-dishes[b.id][2]||a.total-b.total);
 document.querySelector('#replace-count').textContent='Подходящих вариантов: '+rows.length;
 document.querySelector('#replace-list').innerHTML=rows.map(option=>{
   const recipe=dishes[option.id];
   return btn(escapeHtml(recipe[0])+'<small class="basket-line">'+escapeHtml(dishCuisine(option.id))+' · '+recipe[2]+' мин · '+replacementLabel(option)+'</small>','suggest','class="option budget-choice" '+optionAttrs(option));
 }).join('')||'<p>По этим условиям подходящих альтернатив нет. Попробуйте изменить фильтры в этом окне.</p>';
}
function previewReplacement(w,option){
 const plan=w.plan.map(row=>[...row]);
 const count=portions(w);
 const before=ingredients(plan.flat(),count);
 plan[option.day][option.index]=option.id;
 const after=ingredients(plan.flat(),count);
 const rows=[...new Set([...Object.keys(before),...Object.keys(after)])].sort((a,b)=>a.localeCompare(b,'ru')).flatMap(product=>{
   const old=basketLine(product,before[product]||0), next=basketLine(product,after[product]||0);
   if(Math.abs(next.need-old.need)<1e-7)return [];
   const unit=products[product][0];
   const packsChanged=old.count!==next.count;
   return ['<li><strong>'+escapeHtml(product)+'</strong> · '+formatQuantity(old.need)+' → '+formatQuantity(next.need)+' '+unit+
     (packsChanged?' · упаковок '+old.count+' → '+next.count:old.count!==undefined?' · упаковок столько же':'')+'</li>'];
 });
 modal('Подтвердить замену','<p>'+days[option.day]+' · '+escapeHtml(dishes[option.id][0])+'</p><p><strong>'+replacementLabel(option)+'</strong></p>'+
 '<h3>Изменения в списке покупок</h3>'+(rows.length?'<ul>'+rows.join('')+'</ul>':'<p>Объёмы покупок остаются прежними.</p>')+
 '<div class="actions">'+btn('К вариантам','replace','data-day="'+option.day+'" data-slot="'+option.index+'"')+
 btn('Подтвердить замену','choose','class="primary" '+optionAttrs(option))+'</div>');
}
function profileFromLegacy(a){
 return {adults:a[0]+1-(a[7]||0),children:a[7]||0,portions:0,meals:a[1].map(i=>slots[i]),off:[],cuisines:[],foods:[[],['Крупы'],['Овощи'],['Фрукты']][a[2]],allergy:null,allergens:[],nuts:[],excluded:a[3].map(i=>['Шампиньоны','Помидоры','Яблоки'][i]),manual:[],manualType:'',weekday:[30,45,60][a[4]],weekend:0,frequency:a[5]?'pair':'daily',equipment:[],budget:Number.isFinite(budgets[a[6]])?budgets[a[6]]:0,unlimited:a[6]===3,budgetMode:'variety',notes:Array(7).fill('')};
}
function selectedGroup(title,field,options,values){
 return '<fieldset><legend>'+title+'</legend><div class="quiz-options">'+options.map(option=>'<label class="option"><input type="checkbox" data-field="'+field+'" data-list value="'+escapeHtml(option)+'" '+(values.includes(option)?'checked':'')+'>'+option+'</label>').join('')+'</div></fieldset>';
}
function numberField(label,field,value,min,max){
 return '<label class="quiz-field">'+label+'<input data-field="'+field+'" type="number" min="'+min+'" max="'+max+'" step="1" value="'+(value||0)+'"></label>';
}
function selectField(label,field,options,value){
 return '<label class="quiz-field">'+label+'<select data-field="'+field+'">'+Object.entries(options).map(([key,name])=>'<option value="'+key+'" '+(String(value)===key?'selected':'')+'>'+name+'</option>').join('')+'</select></label>';
}
const portions = w => w.profile ? (w.profile.portions||w.profile.adults+w.profile.children) : w.a[0]+1;
const limit = w => w.profile ? (w.profile.unlimited?Infinity:w.profile.budget) : budgets[w.a[6]];
function quiz(){
 const {step,profile:p}=state.draft;
 let fields='';
 switch(step){
 case 0: fields='<div class="quiz-options">'+numberField('Взрослые','adults',p.adults,0,99)+numberField('Дети','children',p.children,0,99)+numberField('Порций вручную (0 — по числу людей)','portions',p.portions,0,198)+'</div>';break;
 case 1: fields=selectedGroup('Приёмы пищи','meals',slots,p.meals)+selectedGroup('В эти дни дома не едим','off',days,p.off);break;
 case 2: fields=selectedGroup('Кухни мира','cuisines',cuisineOptions,p.cuisines)+selectedGroup('Любимые продукты и блюда','foods',foodOptions,p.foods);break;
 case 3: fields=selectField('У семьи есть аллергены для исключения?','allergy',{'':'Выберите ответ',yes:'Да',no:'Аллергенов для исключения нет'},p.allergy??'')+
 (p.allergy==='yes'?selectedGroup('Аллергены','allergens',allergenOptions,p.allergens)+selectedGroup('Конкретные орехи','nuts',nutOptions,p.nuts):'')+
 '<label class="quiz-field">Найти продукт в каталоге<input type="search" id="ingredient-search" aria-controls="ingredient-options"></label><div id="ingredient-options">'+selectedGroup('Продукты, которые семья не ест','excluded',Object.keys(products),p.excluded)+'</div>'+
 selectField('Уточнение из поля ниже','manualType',{'':'Обычная заметка',allergen:'Аллерген',exclude:'Продукт для исключения'},p.manualType)+'<p>Чтобы добавить свои исключения, выберите тип уточнения и перечислите названия через запятую. Состав покупных продуктов и маркировку проверяйте на упаковке.</p>';break;
 case 4: fields='<div class="quiz-options">'+selectField('В будни','weekday',timeOptions,p.weekday)+selectField('В выходные','weekend',timeOptions,p.weekend)+selectField('Частота готовки','frequency',{daily:'Каждый день',pair:'На два дня',mixed:'Чередовать'},p.frequency)+'</div>'+selectedGroup('Какая техника доступна?','equipment',['Плита','Духовка','Мультиварка','Аэрогриль'],p.equipment);break;
 case 5: fields='<p>Смета учитывает целые упаковки и весовые продукты. Цены встроенные, ориентировочные.</p><div class="quiz-options">'+numberField('Лимит на неделю, ₽','budget',p.budget,0,9999999)+selectField('Как применять лимит?','unlimited',{false:'Учитывать сумму',true:'Без лимита'},p.unlimited)+selectField('Что важнее?','budgetMode',{save:'Сэкономить',variety:'Добавить разнообразия в пределах бюджета'},p.budgetMode)+'</div>';break;
 case 6: fields='<p>Добавьте пожелания, которые относятся ко всей неделе.</p>';break;
 }
 return '<section class="card formcard"><span class="kicker">Вопрос '+(step+1)+' из 7</span><progress aria-label="Ход анкеты" value="'+(step+1)+'" max="7"></progress><h1 id="q">'+quizTitles[step]+'</h1>'+fields+'<label class="note">Дополнения и замечания <small>Необязательно</small><textarea id="quiz-note" maxlength="4000" placeholder="'+escapeHtml(quizHints[step])+'">'+escapeHtml(p.notes[step])+'</textarea></label><p id="quiz-error" role="alert"></p><div class="actions">'+btn('Назад','back')+btn(step===6?'Проверить ответы':'Далее','next','class="primary"')+'</div></section>';
}
function validateStep(step,p){
 if(step===0 && (!p.adults&&!p.children || ![p.adults,p.children,p.portions].every(Number.isInteger) || p.adults<0 || p.adults>99 || p.children<0 || p.children>99 || p.portions<0 || p.portions>198))return 'Укажите от 1 человека и проверьте количество порций.';
 if(step===1 && (!p.meals.length||p.off.length===7))return 'Выберите хотя бы один приём пищи и оставьте хотя бы один день для домашнего меню.';
 if(step===3){
   p.manual=[];
   if(!p.allergy)return 'Выберите, есть ли аллергены для исключения.';
   if(p.manualType){
     const terms=p.notes[3].split(/[,;\n]+/).map(normalize).filter(Boolean);
     if(!terms.length)return 'Введите название аллергена или продукта.';
     const unknown=terms.filter(term=>!lookup.has(term));
     if(unknown.length)return 'Не удалось сопоставить с каталогом: '+unknown.join(', ')+'. Уточните название перед подбором.';
     p.manual=[...new Set(terms.map(term=>lookup.get(term)))];
   }
   if(p.allergy==='yes'&&!p.allergens.length&&!p.nuts.length&&!(p.manualType==='allergen'&&p.manual.length))return 'Выберите аллерген или добавьте его вручную.';
 }
 if(step===5&&!p.unlimited&&(!Number.isInteger(p.budget)||p.budget<=0||p.budget>9999999))return 'Введите сумму от 1 до 9 999 999 ₽ или выберите «Без лимита».';
 return '';
}
function heading(title){return '<div class="sectionhead"><div><span class="kicker">'+span()+'</span><h1>'+title+'</h1></div></div>'}
function replacementLabel(option){
 const difference=Math.round(option.delta);
 return (difference>0?'+':'')+money(difference)+' · корзина '+money(option.total);
}
function optionAttrs(option){
 return 'data-id="'+option.id+'" data-day="'+option.day+'" data-slot="'+option.index+'"';
}
function recommendations(w,total){
 if(total>=limit(w))return '';
 const alternatives=w.plan.flatMap((row,day)=>row.flatMap((id,index)=>
   id===null||w.profile?.off.includes(days[day])?[]:replacementOptions(w,day,index)
 )).filter(option=>option.gain>0);
 alternatives.sort((a,b)=>b.gain-a.gain||a.total-b.total);
 const seen=new Set();
 const selected=alternatives.filter(option=>{if(seen.has(option.id))return false;seen.add(option.id);return true}).slice(0,3);
 if(!selected.length)return '<p>Текущая подборка не предлагает более разнообразных замен в пределах выбранных условий.</p>';
 return '<div class="budget-suggestions"><h3>Как разнообразить меню</h3>'+selected.map(option=>
   '<div class="row"><span><strong>'+escapeHtml(dishes[option.id][0])+'</strong><br><small>'+days[option.day]+' · '+replacementLabel(option)+'</small></span>'+
   btn('Выбрать','suggest',optionAttrs(option))+'</div>').join('')+'</div>';
}
function budgetCard(w,total){
 const cap=limit(w);
 const balance=cap-total;
 const summary=!Number.isFinite(cap)?'Без лимита':balance>=0?'Остаток '+money(balance):'Сверх лимита '+money(-balance);
 return '<section class="card budget"><h2>Бюджет недели</h2><div class="budget-totals"><div>Корзина<strong>'+money(total)+
 '</strong></div>'+(Number.isFinite(cap)?'<div>Лимит<strong>'+money(cap)+'</strong></div>':'')+'<div>'+summary+'</div></div>'+
 '<p>Ориентировочная стоимость с учётом целых упаковок. '+(w.profile?.budgetMode==='save'?'Режим «Сэкономить».':'Режим «Разнообразие».')+'</p>'+
 recommendations(w,total)+'</section>';
}
function mealCard(w,id,day,index){
 const attrs='data-day="'+day+'" data-slot="'+index+'"';
 if(id===null){
   const away=w.profile?.off.includes(days[day]);
   const hasOptions=!away&&choices(w.a,w.a[1][index],day,w.profile).length;
   return '<div class="meal"><div><small>'+slots[w.a[1][index]]+'</small><strong>'+
   (away?'Едим вне дома':hasOptions?'Не подобрано в пределах бюджета':'В текущем каталоге нет подходящего блюда')+
   '</strong></div>'+(hasOptions?btn('Подобрать','replace',attrs):'')+'</div>';
 }
 const recipe=dishes[id];
 return '<div class="meal">'+img(id)+'<div><small>'+slots[recipe[1]]+' · '+recipe[2]+' мин</small><strong>'+escapeHtml(recipe[0])+'</strong></div>'+
 '<div class="actions">'+btn('Рецепт','recipe','data-id="'+id+'"')+btn('Заменить','replace',attrs)+'</div></div>';
}
function menu(){
 const w=week(),total=basketCost(w.plan,portions(w));
 const family=w.profile||profileFromLegacy(w.a);
 return heading('Моё меню')+'<div class="card"><h3>'+(state.answers?'Меню вашей семьи':'Меню для знакомства')+'</h3><p>'+
 'Порций на приём пищи — '+portions(w)+'. Взрослых — '+family.adults+', детей — '+family.children+'. '+w.a[1].map(i=>slots[i]).join(', ')+
 '.</p>'+btn(state.answers?'Изменить ответы и бюджет':'Настроить по анкете','quiz')+'</div>'+budgetCard(w,total)+
 w.plan.map((day,n)=>'<section class="card"><h3>'+days[n]+' · '+labelDate(n)+'</h3>'+day.map((id,j)=>mealCard(w,id,n,j)).join('')+'</section>').join('')+
 '<label class="note">Заметка к неделе<textarea id="note" maxlength="4000" placeholder="Например, приготовить суп заранее"></textarea></label>'+navigation();
}
function daySelect(id,val,all){return '<label>Показать <select id="'+id+'">'+(all?'<option value="-1">Вся неделя</option>':'')+days.map((d,i)=>'<option value="'+i+'" '+(val===i?'selected':'')+'>'+d+', '+labelDate(i)+'</option>').join('')+'</select></label>'}
function shop(){
 const w=week(),items={}, dates=shopDay===-1?days.map((_,i)=>i):[shopDay];
 dates.forEach(i=>Object.entries(quantities(i)).forEach(([p,n])=>{(items[p]??={n:0,days:[]}).n+=n;items[p].days.push(i)}));
 function rows(fresh){return Object.keys(items).filter(p=>!!products[p][2]===fresh).sort((a,b)=>a.localeCompare(b,'ru')).map(p=>{
 const x=items[p],count=x.days.filter(i=>w.checked[i+'|'+p]).length, line=basketLine(p,x.n);
 const detail=shopDay===-1?(line.count?'Купить '+line.count+' уп. по '+packs[p][0]+' '+products[p][0]+' · ':'')+money(line.cost):'';
 return '<label class="check"><input type="checkbox" data-buy="'+p+'" data-days="'+x.days.join(',')+'" '+(count===x.days.length?'checked':count?'data-mixed':'')+'><span>'+p+(detail?'<small class="basket-line">'+detail+'</small>':'')+'</span><strong>'+formatQuantity(x.n)+' '+products[p][0]+'</strong></label>'}).join('')||'<p>Покупок в этой группе нет.</p>'}
 const tomorrow=new Date();tomorrow.setDate(tomorrow.getDate()+1);
 const di=days.findIndex((_,i)=>iso(dateAt(state.current,i))===iso(tomorrow));
 return heading('Список продуктов')+(shopDay===-1?'<p>Корзина на неделю — <strong>'+money(basketCost(w.plan,portions(w)))+'</strong>. Справа указано, сколько нужно для блюд.</p>':'')+'<div class="sectionhead">'+daySelect('shopday',shopDay,true)+(di>=0?btn('На завтра','tomorrow','data-day="'+di+'"'):'')+'</div><div class="tiles"><section class="card"><h2>Свежие продукты</h2>'+rows(true)+'</section><section class="card"><h2>В кладовую</h2>'+rows(false)+'</section></div>'+navigation()
}
function recipes(){return heading('Рецепты')+'<div class="sectionhead">'+daySelect('recday',recipeDay,false)+'</div><div class="grid">'+week().plan[recipeDay].filter(id=>id!==null).map(id=>'<button class="card rec" data-act="recipe" data-id="'+id+'">'+img(id)+'<span><small>'+slots[dishes[id][1]]+' · '+dishes[id][2]+' мин</small><h3>'+escapeHtml(dishes[id][0])+'</h3></span></button>').join('')+'</div>'+(!week().plan[recipeDay].some(id=>id!==null)?'<p>На этот день рецептов нет.</p>':'')+navigation()}
function render(){
 document.documentElement.dataset.theme=state.theme;document.querySelector('#theme').value=state.theme;
 document.querySelectorAll('nav button').forEach(b=>{if(b.dataset.page===page)b.setAttribute('aria-current','page');else b.removeAttribute('aria-current')});
 main.innerHTML=({home,quiz,menu,shop,recipes,catalog})[page]();
 if(page==='menu')document.querySelector('#note').value=week().note;
 if(page==='catalog'){catalogShown=30;renderCatalogList()}
 main.querySelectorAll('[data-mixed]').forEach(el=>el.indeterminate=true)
}
function modal(title,body){document.querySelector('#inside').innerHTML='<h2 id="modalTitle">'+title+'</h2>'+body;dialog.setAttribute('aria-labelledby','modalTitle');if(!dialog.open)dialog.showModal()}
function readQuizNumber(input){
 state.draft.profile[input.dataset.field]=input.validity.badInput?NaN:Number(input.value);
}

document.addEventListener('input',e=>{
 if(e.target.id==='catalog-search'){catalogShown=30;renderCatalogList()}
 if(['replace-search','replace-price'].includes(e.target.id))renderReplacementList();
 if(e.target.type==='number'&&e.target.dataset.field){
   readQuizNumber(e.target);
   save();
 }
 if(e.target.id==='quiz-note'){state.draft.profile.notes[state.draft.step]=e.target.value;save()}
 if(e.target.id==='ingredient-search'){
   const query=normalize(e.target.value);
   main.querySelectorAll('#ingredient-options .option').forEach(label=>{label.hidden=!normalize(label.textContent).includes(query)&&!label.querySelector('input').checked});
 }
 if(e.target.id==='note'){week().note=e.target.value;save()}
});
document.addEventListener('change',e=>{
 const el=e.target;
 if(el.id==='catalog-cuisine'){catalogShown=30;renderCatalogList()}
 if(['replace-cuisine','replace-time','replace-sort'].includes(el.id))renderReplacementList();
 if(el.id==='theme'){state.theme=el.value;document.documentElement.dataset.theme=state.theme;save()}
 if(el.dataset.field){
   const field=el.dataset.field,p=state.draft.profile;
   if(el.hasAttribute('data-list')){
     p[field]=[...main.querySelectorAll('[data-field="'+field+'"]:checked')].map(input=>input.value);
   }else if(el.type==='number'){readQuizNumber(el)}
   else if(['weekday','weekend'].includes(field)){p[field]=Number(el.value)}
   else if(field==='unlimited'){p[field]=el.value==='true'}
   else {p[field]=el.value}
   if(field==='allergy'){render();main.querySelector('[data-field="allergy"]').focus()}
   save()
 }
 if(el.id==='shopday'||el.id==='recday'){if(el.id==='shopday')shopDay=+el.value;else recipeDay=+el.value;render();document.getElementById(el.id).focus()}
 if(el.dataset.buy){el.dataset.days.split(',').forEach(i=>{const k=i+'|'+el.dataset.buy;if(el.checked)week().checked[k]=true;else delete week().checked[k]});save()}
});
function finishQuiz(){
 const p=state.draft.profile,a=copy(state.draft.a),old=state.weeks[state.current];
 a[1]=slots.map((name,i)=>p.meals.includes(name)?i:-1).filter(i=>i>=0);
 const w=buildWeek(a,p);
 if(old)w.note=old.note;
 state.answers=copy(a);state.profile=copy(p);state.weeks[state.current]=w;state.draft=null;save();go('menu')
}
function reviewQuiz(){
 const p=state.draft.profile;
 const applied=p.manualType?p.manual:[];
 const notes=p.notes.map((note,i)=>i===3&&applied.length?'':note).filter(note=>note.trim());
 modal('Проверьте ответы','<p>Меню учитывает выбранные дни, приёмы пищи, порции, список исключений, время и доступную технику. Стоимость ориентировочная.</p>'+
 (applied.length?'<p>Добавлены исключения: '+applied.map(escapeHtml).join(', ')+'.</p>':'')+
 (notes.length?'<p>Эти заметки сохранены. Проверьте их вручную при просмотре меню:</p><ul>'+notes.map(note=>'<li>'+escapeHtml(note)+'</li>').join('')+'</ul>':'')+
 (state.weeks[state.current]?'<p>Меню этой недели будет пересчитано, а отметки покупок сброшены. Заметка к неделе сохранится.</p>':'')+
 btn('Составить меню','finish','class="primary"'));
}
document.addEventListener('click',e=>{
 const b=e.target.closest('button');if(!b)return;
 if(b.dataset.page){go(b.dataset.page);return}
 const {act,day,slot,id}=b.dataset,n=Number(day),j=Number(slot);
 switch(act){
 case 'quiz':go('quiz');break;
 case 'back':if(!state.draft.step){go('home');break}state.draft.step--;save();go('quiz');break;
 case 'next':{
   const draft=state.draft;
   // Read the displayed values before validation, even if a field is still focused.
   main.querySelectorAll('input[type="number"][data-field]').forEach(readQuizNumber);
   const error=validateStep(draft.step,draft.profile);
   if(error){document.querySelector('#quiz-error').textContent=error;break}
   save();
   if(draft.step===6){reviewQuiz();break}
   draft.step++;save();go('quiz');break
 }
 case 'finish':dialog.close();finishQuiz();break;
 case 'week':state.current=iso(dateAt(state.current,Number(b.dataset.n)*7));save();go(page);break;
 case 'tomorrow':shopDay=n;go('shop');break;
 case 'recipe':modal(escapeHtml(dishes[+id][0]),recipeContent(+id,portions(week())));break
 case 'catalog-recipe':{
   const recipe=catalogueById.get(b.dataset.ref);
   if(recipe)modal(escapeHtml(recipe.title),recipe.id.startsWith('core:')?recipeContent(+recipe.id.slice(5),2):worldCard(recipe));
   break
 }
 case 'catalog-more':{
   const previous=catalogShown;catalogShown+=30;renderCatalogList();
   document.querySelectorAll('[data-act="catalog-recipe"]')[previous]?.focus();break
 }
 case 'replace':openReplacement(week(),n,j);break
 case 'suggest':{
   const w=week(),option=replacementOptions(w,n,j).find(option=>option.id===+id);
   if(option)previewReplacement(w,option);
   break
 }
 case 'choose':{
   const w=week(),option=replacementOptions(w,n,j).find(option=>option.id===+id);
   if(!option)break;
   const before=quantities(n);
   w.plan[n][j]=option.id;
   const after=quantities(n);
   for(const p of new Set([...Object.keys(before),...Object.keys(after)])){
     if(before[p]!==after[p])delete w.checked[n+'|'+p]
   }
   save();replacementPicker=null;dialog.close();render();main.querySelector('[data-act="replace"][data-day="'+n+'"][data-slot="'+j+'"]')?.focus();break
 }
 case 'delete':try{localStorage.removeItem(key);state=fresh();shopDay=-1;recipeDay=0;dialog.close();document.querySelector('#warning').hidden=true;go('home')}catch{dialog.close();warn('Удаление не удалось. Проверьте настройки хранения в браузере.')}break
 }
 if(b.id==='close'){replacementPicker=null;dialog.close()}
 if(b.id==='erase')modal('Удалить мои данные?','<p>Будут удалены меню всех недель, ответы, заметки, отметки и выбранная тема этого приложения.</p>'+btn('Да, удалить','delete'));
 if(b.id==='export'){try{const url=URL.createObjectURL(new Blob([JSON.stringify(state,null,2)],{type:'application/json'}));const link=document.createElement('a');link.href=url;link.download='menu-'+iso(new Date())+'.json';link.click();setTimeout(()=>URL.revokeObjectURL(url),10000)}catch{warn('Не удалось скачать файл. Попробуйте разрешить загрузки в браузере.')}}
});
render();
