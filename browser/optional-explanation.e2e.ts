import {test,expect} from '@playwright/test';

test('ordinary practice accepts an empty authored explanation and restores the result',async({page})=>{
 await page.goto('train/basics/');
 await page.getByRole('heading',{name:'Тестовая задача'}).waitFor();
 await page.locator('.task-number').nth(1).click();
 await page.getByRole('radio',{name:/OK/}).check();
 await page.getByLabel('Вывод программы',{exact:true}).fill('3217');
 await expect(page.getByLabel('Обоснование',{exact:true})).toHaveValue('');
 await page.getByRole('button',{name:/Проверить/}).click();
 await expect(page.getByRole('status')).toHaveText('Верно');
 await expect(page.getByText(/Обоснование пропущено/)).toBeVisible();
 await expect(page.locator('.task-number').nth(1)).toHaveClass(/status-correct/);
 await page.reload();
 await expect(page.getByRole('status')).toHaveText('Верно');
 await page.goto('statistics/');
 await expect(page.getByTestId('stats-accuracy')).toHaveText('100%');
 await expect(page.getByTestId('stats-mistakes')).toHaveText('0');
 await expect(page.getByTestId('stats-pending')).toHaveText('0');
});

test('adaptive UB can be checked with no reason and is counted correct',async({page})=>{
 const key='cpp-trainer:v1:session:adaptive';
 await page.addInitScript(key=>{
  if(!localStorage.getItem(key))localStorage.setItem(key,JSON.stringify({index:0,adaptive:{currentId:'e2024-v1-2-1',recent:[],weakness:{lifetime:2},counts:{correct:0,incorrect:0,review:0,skipped:0}}}));
 },key);
 await page.goto('train/adaptive/');
 await page.getByRole('radio',{name:/UB/}).check();
 await expect(page.getByRole('button',{name:/Проверить/})).toBeEnabled();
 await page.keyboard.press('Control+Enter');
 await expect(page.getByRole('status')).toHaveText('Верно');
 await expect(page.getByRole('button',{name:'Обоснование верно',exact:true})).toHaveCount(0);
 await page.getByRole('button',{name:/Следующая задача/}).click();
 await expect(page.getByTestId('adaptive-completed')).toHaveText('1');
 await expect.poll(()=>page.evaluate(k=>JSON.parse(localStorage.getItem(k)!).adaptive.counts.correct,key)).toBe(1);
 await expect.poll(()=>page.evaluate(k=>JSON.parse(localStorage.getItem(k)!).adaptive.weakness.lifetime,key)).toBe(1);
});

test('archive review retains required explanations',async({page})=>{
 await page.goto('exams/exam-2024-1/review/');
 await page.getByRole('radio',{name:/OK/}).check();
 await page.getByLabel('Вывод программы',{exact:true}).fill('3217');
 const submit=page.getByRole('button',{name:/Проверить/});
 await expect(submit).toBeDisabled();
 await page.getByLabel('Обоснование',{exact:true}).fill('Порядок не задан.');
 await expect(submit).toBeEnabled();
});

test('strict custom practice retains mandatory explanations',async({page})=>{
 await page.addInitScript(()=>{
  const config={topics:['lifetime'],difficulty:'all',count:1,selection:'random',format:'practice',duration:30,requireExplanation:true};
  localStorage.setItem('cpp-trainer:v1:builder',JSON.stringify({config,session:{id:'strict',config,ids:['e2024-v1-2-1'],weakness:{}}}));
 });
 await page.goto('train/custom/');
 await page.getByRole('radio',{name:/UB/}).check();
 const submit=page.getByRole('button',{name:/Проверить/});
 await expect(submit).toBeDisabled();
 await page.getByLabel('Обоснование',{exact:true}).fill('Чтение неинициализированного значения.');
 await expect(submit).toBeEnabled();
});
