import {test,expect} from '@playwright/test';
const key='cpp-trainer:v1:session:adaptive';
async function seed(page:import('@playwright/test').Page,id:string){
 await page.addInitScript(({key,id})=>{
  if(!localStorage.getItem(key))localStorage.setItem(key,JSON.stringify({index:0,adaptive:{currentId:id,recent:[],weakness:{},counts:{correct:0,incorrect:0,review:0,skipped:0}}}));
 },{key,id});
}
test('adaptive starts with one random task and preserves it on reload',async({page})=>{
 await page.goto('train/adaptive/');
 await expect(page.getByRole('heading',{name:'Исходный код'})).toBeVisible();
 await expect(page.locator('.task-nav')).toHaveCount(0);
 await expect(page.getByTestId('problem-topic')).toHaveCount(0);
 await expect.poll(()=>page.evaluate(k=>JSON.parse(localStorage.getItem(k)??'{}').adaptive?.currentId,key)).toBeTruthy();
 const id=await page.evaluate(k=>JSON.parse(localStorage.getItem(k)!).adaptive.currentId,key);
 await page.reload();
 await expect(page.getByRole('heading',{name:'Исходный код'})).toBeVisible();
 expect(await page.evaluate(k=>JSON.parse(localStorage.getItem(k)!).adaptive.currentId,key)).toBe(id);
});
test('wrong answer increases topic priority once, skip is neutral and next is fresh',async({page})=>{
 await seed(page,'demo');
 await page.goto('train/adaptive/');
 await page.getByRole('radio',{name:/OK/}).check();
 await page.getByLabel('Вывод программы',{exact:true}).fill('4');
 await page.getByRole('button',{name:/Проверить/}).click();
 await expect(page.getByRole('status')).toHaveText('Есть ошибки в деталях');
 await page.reload();
 await expect(page.getByRole('status')).toHaveText('Есть ошибки в деталях');
 await page.getByRole('button',{name:/Следующая задача/}).click();
 await expect(page.getByTestId('adaptive-completed')).toHaveText('1');
 await expect(page.getByRole('heading',{name:'Исходный код'})).toBeVisible();
 await expect(page.getByRole('radio',{name:/OK/})).not.toBeChecked();
 await expect.poll(()=>page.evaluate(k=>JSON.parse(localStorage.getItem(k)!).adaptive.weakness.basics,key)).toBe(2);
 const second=await page.evaluate(k=>JSON.parse(localStorage.getItem(k)!).adaptive.currentId,key);
 expect(second).not.toBe('demo');
 await page.getByRole('button',{name:'Пропустить',exact:true}).click();
 await expect(page.getByTestId('adaptive-completed')).toHaveText('2');
 await expect.poll(()=>page.evaluate(k=>JSON.parse(localStorage.getItem(k)!).adaptive.counts.skipped,key)).toBe(1);
 const state=await page.evaluate(k=>JSON.parse(localStorage.getItem(k)!).adaptive,key);
 expect(state.weakness).toEqual({basics:2});
 expect(state.currentId).not.toBe(second);
 expect(state.currentId).not.toBe('demo');
});
test('negative self-review counts as a topic error',async({page})=>{
 await seed(page,'e2024-v1-01');
 await page.goto('train/adaptive/');
 await page.getByRole('radio',{name:/OK/}).check();
 await page.getByLabel('Вывод программы',{exact:true}).fill('3217');
 await page.getByLabel('Обоснование',{exact:true}).fill('Не уверен в порядке.');
 await page.getByRole('button',{name:/Проверить/}).click();
 await page.getByRole('button',{name:'Нужно повторить',exact:true}).click();
 await page.getByRole('button',{name:/Следующая задача/}).click();
 await expect.poll(()=>page.evaluate(k=>JSON.parse(localStorage.getItem(k)!).adaptive.weakness.basics,key)).toBe(2);
});
