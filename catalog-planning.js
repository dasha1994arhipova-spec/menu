'use strict';
// В меню попадают только рецепты, для которых все продукты сопоставлены
// с локальным справочником цен. Числа для ложек и штук приблизительные.
Object.assign(products,{
 'Соль':['г',.07], 'Чеснок':['г',.42,1], 'Сахар':['г',.10], 'Масло сливочное':['г',1.05,1],
 'Яйца':['шт.',12,1], 'Молоко':['мл',.11,1], 'Сливки':['мл',.66,1], 'Лимон':['г',.28,1],
 'Лайм':['г',.53,1], 'Имбирь':['г',.89,1], 'Перец чёрный':['г',3.5], 'Зира':['г',2.6],
 'Уксус':['мл',.18], 'Кинза':['г',1.3,1], 'Чили':['г',1.15,1], 'Куркума':['г',2.8],
 'Томатная паста':['г',.52], 'Масло оливковое':['мл',1.55], 'Лавровый лист':['г',4.6],
 'Паприка':['г',3], 'Кориандр':['г',2.5], 'Капуста':['г',.075,1], 'Укроп':['г',1.2,1],
 'Огурцы':['г',.23,1], 'Баклажаны':['г',.25,1], 'Мёд':['г',.6], 'Свинина':['г',.68,1],
 'Говядина':['г',.96,1], 'Креветки очищенные':['г',1.55], 'Баранина':['г',1.05,1],
 'Дрожжи сухие':['г',2.1], 'Изюм':['г',.55], 'Сода':['г',.18], 'Разрыхлитель':['г',2.2],
 'Хлеб':['г',.20,1], 'Бананы':['г',.16,1], 'Кокосовое молоко':['мл',.6], 'Тимьян':['г',4],
 'Мята':['г',2,1], 'Орегано':['г',3.3], 'Панировочные сухари':['г',.3],
 'Соевый соус':['мл',.55], 'Кунжут':['г',.7], 'Шпинат':['г',.65,1], 'Сметана':['г',.45,1]
});
Object.assign(packs,{
 'Соль':[500,35], 'Сахар':[1000,100], 'Масло сливочное':[180,190], 'Яйца':[10,120],
 'Молоко':[900,99], 'Сливки':[200,132], 'Томатная паста':[140,73], 'Масло оливковое':[250,390],
 'Креветки очищенные':[300,465], 'Кокосовое молоко':[400,240], 'Соевый соус':[150,83], 'Сметана':[200,90]
});
const standardIngredients = {
 salt:['Соль',0,6], onion:['Лук',100], onions:['Лук',100], oil:['Масло растительное',0,5],
 garlic:['Чеснок',4], flour:['Мука',0,3], butter:['Масло сливочное',0,5],
 egg:['Яйца',1], eggs:['Яйца',1], sugar:['Сахар',0,4], potato:['Картофель',150],
 rice:['Рис'], tomato:['Помидоры',110], tomatoes:['Помидоры',110], water:[''],
 beef:['Говядина'], milk:['Молоко'], chicken:['Куриное филе'], lemon:['Лимон',120],
 cream:['Сливки'], carrot:['Морковь',90], ginger:['Имбирь'], pepper:['Перец чёрный',0,2.3],
 cumin:['Зира',0,2], parsley:['Петрушка',2], cinnamon:['Корица',0,2.6], vinegar:['Уксус',0,5],
 cilantro:['Кинза',2], lamb:['Баранина'], chili:['Чили',14,2], turmeric:['Куркума',0,3],
 lime:['Лайм',70], tomatopaste:['Томатная паста',0,5], oliveoil:['Масло оливковое',0,5],
 pork:['Свинина'], bayleaf:['Лавровый лист',.2], bay:['Лавровый лист',.2],
 paprika:['Паприка',0,2.3], coriander:['Кориандр',0,2], cabbage:['Капуста'],
 oregano:['Орегано',0,1], coconutmilk:['Кокосовое молоко'], dill:['Укроп',2],
 thyme:['Тимьян',.8,1], mint:['Мята',2,1], bread:['Хлеб',30], raisins:['Изюм'],
 prawns:['Креветки очищенные'], aubergine:['Баклажаны',230], cucumber:['Огурцы',140],
 honey:['Мёд',0,7], yogurt:['Йогурт натуральный'], yoghurt:['Йогурт натуральный'],
 sourcream:['Сметана'], mushrooms:['Шампиньоны'], breadcrumbs:['Панировочные сухари',0,2.5],
 spinach:['Шпинат'], sesame:['Кунжут',0,3], soda:['Сода',0,4], soysauce:['Соевый соус',0,5],
 bakingpowder:['Разрыхлитель',0,4], yeast:['Дрожжи сухие'], lentils:['Чечевица'],
 banana:['Бананы',110], bananas:['Бананы',110]
};
Object.assign(products,{
 'Твёрдый сыр':['г',1.15,1],'Сладкий перец':['г',.36,1],'Пита':['г',.42,1],'Свёкла':['г',.07,1],
 'Чили сушёный':['г',3.3],'Листовая капуста':['г',.43,1],'Арахисовая паста':['г',.67],
 'Сельдерей':['г',.27,1],'Тмин':['г',2.5],'Зелёный лук':['г',.9,1],'Кардамон':['г',6.8],
 'Майоран':['г',4.1],'Топлёное масло':['г',1.9],'Сушёный бербере':['г',4.3],
 'Нут сухой':['г',.25],'Фасоль сухая':['г',.29],'Лук-шалот':['г',.45,1],
 'Кукурузный крахмал':['г',.4],'Горчица':['г',.47],'Мука кукурузная':['г',.22],
 'Петрушка свежая':['г',1.3,1],'Рыбный соус':['мл',.85],'Зелёный горошек':['г',.45],
 'Вайтбейт':['г',1.5,1]
});
Object.assign(packs,{'Пита':[250,105],'Арахисовая паста':[250,168],'Нут сухой':[450,113],'Фасоль сухая':[450,130],'Рыбный соус':[150,128]});
Object.assign(standardIngredients,{
 cheese:['Твёрдый сыр'],pita:['Пита',65],pitabread:['Пита',65],flatbread:['Пита',65],
 apples:['Яблоки',150],apple:['Яблоки',150],beetroot:['Свёкла',130],collard:['Листовая капуста'],
 berbere:['Сушёный бербере',0,2.5],piripiri:['Чили сушёный',.7],greenchili:['Чили',14],
 peanutbutter:['Арахисовая паста',0,5],celery:['Сельдерей',45],ice:[''],
 caraway:['Тмин',0,2],spring:['Зелёный лук',12],springonion:['Зелёный лук',12],
 cardamom:['Кардамон',.2,2],marjoram:['Майоран',0,1.2],ghee:['Топлёное масло',0,4.5],
 chickpeas:['Нут сухой'],beans:['Фасоль сухая'],shallot:['Лук-шалот',35],
 cornflour:['Кукурузный крахмал',0,2.5],cornmeal:['Мука кукурузная',0,3],
 mustard:['Горчица',0,5],fishsauce:['Рыбный соус',0,5],peas:['Зелёный горошек'],whitebait:['Вайтбейт']
});
const importedSlots={breakfast:0,soup:1,main:2,side:2,snack:3,salad:3,dessert:3};
const importedByDish=new Map();
const baseDishCount=dishes.length;
function pricedAmount(product,amount,unit,piece,tsp){
 if(unit==='toTaste')return ['Соль','Перец чёрный'].includes(product)?(product==='Соль'?1:.25):null;
 if(!Number.isFinite(amount)||amount<=0)return null;
 if(unit==='g'||unit==='kg')return products[product][0]==='г'?amount*(unit==='kg'?1000:1):null;
 if(unit==='ml'||unit==='l')return (products[product][0]==='мл'||product==='Йогурт натуральный')?amount*(unit==='l'?1000:1):null;
 if(['piece','clove','sprig','slice'].includes(unit))return piece?amount*piece:null;
 if(unit==='pinch')return products[product][0]==='г'?amount*.3:null;
 if(unit==='tbsp'||unit==='tsp')return tsp?amount*tsp*(unit==='tbsp'?3:1):null;
 return null;
}
for(const recipe of worldRecipes){
 const slot=importedSlots[recipe.category], need={};
 if(recipe.source!=='uni'||slot===undefined||!recipe.steps.length||recipe.title==='Драники')continue;
 const mapped=recipe.ingredients.every(([,amount,,ingredient,unit])=>{
   const info=ingredient==='pepper'&&unit==='piece'?['Сладкий перец',150]:Object.hasOwn(standardIngredients,ingredient)?standardIngredients[ingredient]:null;
   if(!info)return false;
   const [product,piece,tsp]=info;
   if(!product)return true;
   const used=pricedAmount(product,amount,unit,piece,tsp);
   if(used===null)return false;
   need[product]=(need[product]||0)+used/recipe.servings;
   return true;
 });
 if(!mapped||!Object.keys(need).length)continue;
 const id=dishes.length;
 dishes.push([recipe.title,slot,recipe.minutes,0,[],need,'']);
 importedByDish.set(id,recipe);
}
// Французские, польские и другие рецепты с оригинальными количествами
// остаются доступными в каталоге независимо от планировщика.
