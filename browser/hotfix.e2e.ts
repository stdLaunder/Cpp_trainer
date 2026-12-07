import {test,expect} from '@playwright/test';

test('arrow navigation preserves drafts and works after checking, with bounded indices',async({page})=>{
 await page.goto('train/basics/');
 const current=page.locator('.task-number[aria-current="step"]');
 await expect(current).toHaveText('1');
 await page.keyboard.press('ArrowLeft');
 await expect(current).toHaveText('1');
 await page.keyboard.press('4');
 const output=page.getByLabel('Вывод программы',{exact:true});
 await output.fill('5');
 await output.press('ArrowLeft');
 await expect(current).toHaveText('1');
 await output.press('ArrowRight');
 await expect(current).toHaveText('1');
 await output.blur();
 await page.keyboard.press('ArrowRight');
 await expect(current).toHaveText('2');
 await page.keyboard.press('ArrowLeft');
 await expect(current).toHaveText('1');
 await expect(output).toHaveValue('5');
 await page.getByRole('button',{name:/Проверить/}).click();
 await expect(page.getByRole('status')).toHaveText('Верно');
 await page.keyboard.press('ArrowRight');
 await expect(current).toHaveText('2');
 await page.keyboard.press('ArrowLeft');
 await expect(page.getByRole('status')).toHaveText('Верно');
 const last=page.locator('.task-number').last();
 const number=await last.innerText();
 await last.click();
 await page.keyboard.press('ArrowRight');
 await expect(current).toHaveText(number);
});

test('arrow navigation in exams does not submit and works after submission',async({page})=>{
 await page.goto('exams/exam-2024-1/');
 await page.keyboard.press('ArrowRight');
 await page.getByRole('button',{name:'Начать',exact:true}).click();
 const current=page.locator('.task-number[aria-current="step"]');
 await expect(current).toHaveText('1');
 await page.keyboard.press('ArrowRight');
 await expect(current).toHaveText('2');
 await expect(page.getByLabel('Оставшееся время')).toBeVisible();
 await expect(page.getByRole('heading',{name:'Результаты контрольной'})).toHaveCount(0);
 await page.keyboard.press('ArrowLeft');
 await expect(current).toHaveText('1');
 page.on('dialog',d=>d.accept());
 await page.getByRole('button',{name:'Сдать',exact:true}).click();
 await expect(page.getByRole('heading',{name:'Результаты контрольной'})).toBeVisible();
 await page.keyboard.press('ArrowRight');
 await expect(current).toHaveText('2');
});

test('code indentation survives syntax highlighting and retains line numbers',async({page})=>{
 await page.addInitScript(()=>{
  localStorage.setItem('cpp-trainer:v1:session:adaptive',JSON.stringify({index:0,adaptive:{currentId:'p-a-076',recent:[],weakness:{},counts:{correct:0,incorrect:0,review:0,skipped:0}}}));
 });
 await page.goto('train/adaptive/');
 const lines=page.locator('.code-line code');
 await expect(lines).toHaveCount(10);
 const source=await lines.allTextContents();
 expect(source[2]).toBe('    int x = 0;');
 expect(source[4]).toBe('    {');
 expect(source[5]).toBe('        int y = 1;');
 expect(source[7]).toBe('    }');
 expect(source[9]).toBe('}');
});

test('adaptive arrows never skip an unanswered problem and advance a checked one once',async({page})=>{
 await page.addInitScript(()=>{
  localStorage.setItem('cpp-trainer:v1:session:adaptive',JSON.stringify({index:0,adaptive:{currentId:'demo',recent:[],weakness:{},counts:{correct:0,incorrect:0,review:0,skipped:0}}}));
 });
 await page.goto('train/adaptive/');
 await expect(page.getByTestId('adaptive-completed')).toHaveText('0');
 await page.keyboard.press('ArrowRight');
 await page.keyboard.press('ArrowLeft');
 await expect(page.getByTestId('adaptive-completed')).toHaveText('0');
 await page.keyboard.press('4');
 await page.getByLabel('Вывод программы',{exact:true}).fill('5');
 await page.getByRole('button',{name:/Проверить/}).click();
 await expect(page.getByRole('status')).toHaveText('Верно');
 await page.keyboard.press('ArrowRight');
 await expect(page.getByTestId('adaptive-completed')).toHaveText('1');
 await page.keyboard.press('ArrowLeft');
 await page.keyboard.press('ArrowRight');
 await expect(page.getByTestId('adaptive-completed')).toHaveText('1');
});
