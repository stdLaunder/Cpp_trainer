import {test,expect} from '@playwright/test';
const ids=['p-z-001--original','p-z-001--value','p-z-001--const'];
const adaptiveKey='cpp-trainer:v1:session:adaptive';

test('multipart task has independent drafts, answers, and highlighted modifications',async({page})=>{
 await page.goto('train/basics/');
 await page.getByRole('heading',{name:'Тестовая задача'}).waitFor();
 await page.locator('.task-number').last().click();
 await expect(page.getByRole('region',{name:'Подпункты задачи'})).toBeVisible();
 const parts=page.getByRole('navigation',{name:'Навигация по подпунктам'});
 await expect(parts.getByRole('button')).toHaveCount(3);
 await expect(page.locator('.modified-line')).toHaveCount(0);
 await page.getByRole('radio',{name:/OK/}).check();
 await page.getByLabel('Вывод программы',{exact:true}).fill('6');
 // Move before checking: drafts in the other parts must not be overwritten.
 await parts.getByRole('button',{name:/Подпункт 2:/}).click();
 await expect(page.getByRole('radio',{name:/OK/})).not.toBeChecked();
 await expect(page.locator('.modified-line')).toHaveText(/void update\(int x\)/);
 await page.getByRole('radio',{name:/OK/}).check();
 await page.getByLabel('Вывод программы',{exact:true}).fill('5');
 await page.getByRole('button',{name:/Проверить/}).click();
 await expect(page.getByRole('status')).toHaveText('Верно');
 await parts.getByRole('button',{name:/Подпункт 1:/}).click();
 await expect(page.getByLabel('Вывод программы',{exact:true})).toHaveValue('6');
 await page.getByRole('button',{name:/Проверить/}).click();
 await expect(page.getByRole('status')).toHaveText('Верно');
 await parts.getByRole('button',{name:/Подпункт 3:/}).click();
 await expect(page.locator('.modified-line')).toHaveText(/const int& x/);
 await expect(page.getByText('Изменение к подпункту 2:',{exact:true})).toBeVisible();
 await page.getByRole('radio',{name:/CE/}).check();
 await page.getByRole('button',{name:'Строка 4',exact:true}).click();
 await page.getByRole('button',{name:/Проверить/}).click();
 await expect(page.getByRole('status')).toHaveText('Верно');
 await expect(page.locator('.task-number').last()).toHaveClass(/status-correct/);
 await page.reload();
 await expect(page.getByRole('status')).toHaveText('Верно');
 await expect(parts.getByRole('button',{name:'Подпункт 3: Верно'})).toHaveAttribute('aria-current','step');
 await page.goto('statistics/');
 await expect(page.getByTestId('stats-attempts')).toHaveText('3');
 await expect(page.getByTestId('stats-accuracy')).toHaveText('100%');
});

test('adaptive practice advances through one group before counting the task',async({page})=>{
 await page.addInitScript(({key,id})=>{
  if(!localStorage.getItem(key))localStorage.setItem(key,JSON.stringify({index:0,adaptive:{currentId:id,recent:[],weakness:{},counts:{correct:0,incorrect:0,review:0,skipped:0}}}));
 },{key:adaptiveKey,id:ids[0]});
 await page.goto('train/adaptive/');
 await page.getByRole('radio',{name:/OK/}).check();
 await page.getByLabel('Вывод программы',{exact:true}).fill('6');
 await page.getByRole('button',{name:/Проверить/}).click();
 await page.getByRole('button',{name:/Следующий подпункт/}).click();
 await expect(page.getByTestId('adaptive-completed')).toHaveText('0');
 await page.reload();
 await expect(page.getByText('Подпункт 2 / 3',{exact:true})).toBeVisible();
 await page.getByRole('button',{name:'Пропустить подпункт',exact:true}).click();
 await expect(page.getByText('Подпункт 3 / 3',{exact:true})).toBeVisible();
 await page.getByRole('radio',{name:/CE/}).check();
 await page.getByRole('button',{name:/Проверить/}).click();
 await page.getByRole('button',{name:/Следующая задача/}).click();
 await expect(page.getByTestId('adaptive-completed')).toHaveText('1');
 const state=await page.evaluate(key=>JSON.parse(localStorage.getItem(key)!).adaptive,adaptiveKey);
 expect(state.counts.skipped).toBe(1);
 expect(ids).not.toContain(state.currentId);
});

test('custom exam treats multipart task as one task and grades its parts only after submission',async({page})=>{
 await page.addInitScript(ids=>{
  const config={topics:['basics'],difficulty:'all',count:1,selection:'random',format:'exam',duration:30,requireExplanation:false};
  if(!localStorage.getItem('cpp-trainer:v1:builder'))localStorage.setItem('cpp-trainer:v1:builder',JSON.stringify({config,session:{id:'multipart-exam',config,ids,weakness:{}}}));
 },ids);
 await page.goto('train/custom/');
 await expect(page.getByText(/1 задач · максимум 1 баллов/)).toBeVisible();
 await page.getByRole('button',{name:'Начать',exact:true}).click();
 await expect(page.locator('.task-number')).toHaveCount(1);
 const parts=page.getByRole('navigation',{name:'Навигация по подпунктам'});
 await page.getByRole('radio',{name:/OK/}).check();
 await page.getByLabel('Вывод программы',{exact:true}).fill('6');
 await parts.getByRole('button',{name:/Подпункт 2:/}).click();
 await page.getByRole('radio',{name:/OK/}).check();
 await page.getByLabel('Вывод программы',{exact:true}).fill('5');
 await parts.getByRole('button',{name:/Подпункт 3:/}).click();
 await page.getByRole('radio',{name:/CE/}).check();
 await page.getByLabel('Обоснование',{exact:true}).fill('Нельзя менять значение через const int&.');
 await expect(page.locator('.feedback')).toHaveCount(0);
 await expect(parts.getByRole('button',{name:'Подпункт 3: Ответ сохранён'})).toBeVisible();
 page.on('dialog',d=>d.accept());
 await page.getByRole('button',{name:'Сдать',exact:true}).click();
 await expect(page.getByTestId('exam-earned')).toHaveText('0,8333');
 await expect(page.getByTestId('exam-pending')).toHaveText('0,1667');
 await page.getByRole('button',{name:'Обоснование верно',exact:true}).click();
 await expect(page.getByTestId('exam-earned')).toHaveText('1');
 await page.getByRole('button',{name:'Открыть задачу 1.2',exact:true}).click();
 await expect(page.getByText('Подпункт 2 / 3',{exact:true})).toBeVisible();
});

test('mobile layout and mistake practice keep only the unresolved part',async({page})=>{
 await page.setViewportSize({width:360,height:800});
 await page.goto('train/basics/');
 await page.getByRole('heading',{name:'Тестовая задача'}).waitFor();
 await page.locator('.task-number').last().click();
 await page.getByRole('button',{name:/Подпункт 2:/}).click();
 expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(360);
 await page.getByRole('radio',{name:/OK/}).check();
 await page.getByLabel('Вывод программы',{exact:true}).fill('7');
 await page.getByRole('button',{name:/Проверить/}).click();
 await expect(page.getByRole('status')).toHaveText('Есть ошибки в деталях');
 await page.goto('statistics/');
 await expect(page.getByTestId('stats-mistakes')).toHaveText('1');
 await page.getByRole('link',{name:/Повторить ошибки/}).click();
 await expect(page.getByText('Подпункт 2 / 3',{exact:true})).toBeVisible();
 await expect(page.getByRole('navigation',{name:'Навигация по подпунктам'})).toHaveCount(0);
 await expect(page.locator('.modified-line')).toHaveText(/void update\(int x\)/);
 await page.getByRole('radio',{name:/OK/}).check();
 await page.getByLabel('Вывод программы',{exact:true}).fill('5');
 await page.getByRole('button',{name:/Проверить/}).click();
 await expect(page.getByRole('status')).toHaveText('Верно');
 await page.getByRole('button',{name:'Обновить список ошибок'}).click();
 await expect(page.getByRole('heading',{name:'Нет задач для повторения'})).toBeVisible();
});
