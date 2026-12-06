import {test,expect} from '@playwright/test';

test('archive index links to four complete variants',async({page})=>{
 await page.goto('exams/');
 for(const [year,v,count] of [[2024,1,21],[2024,2,21],[2025,1,16],[2025,2,16]]){
   const link=page.getByRole('link',{name:new RegExp('^Осень '+year+' · Вариант '+v)});
   await expect(link).toBeVisible();
   await expect(link).toContainText(count+' задач');
 }
});

test('old demo supports keyboard, exact output and persisted feedback',async({page})=>{
 await page.goto('train/basics/');
 // Demo sorts before archive IDs.
 await expect(page.getByRole('heading',{name:'Тестовая задача'})).toBeVisible();
 await page.keyboard.press('4');
 await expect(page.getByRole('radio',{name:/OK/})).toBeChecked();
 await page.locator('textarea.stdout').fill('4');
 await page.keyboard.press('Control+Enter');
 await expect(page.getByRole('status')).toHaveText('Есть ошибки в деталях');
 await page.getByRole('button',{name:'Повторить',exact:true}).click();
 await page.locator('textarea.stdout').fill('5');
 await page.keyboard.press('Control+Enter');
 await expect(page.getByRole('status')).toHaveText('Верно');
 await page.reload();
 await expect(page.getByRole('status')).toHaveText('Верно');
});

test('2024 exam keeps drafts and accepts alternate output only after submission',async({page})=>{
 await page.goto('exams/exam-2024-1/');
 await page.getByRole('button',{name:'Начать',exact:true}).click();
 await expect(page.locator('.task-number')).toHaveCount(21);
 await page.getByRole('radio',{name:/OK/}).check();
 await page.locator('textarea.stdout').fill('3217');
 await page.getByLabel('Обоснование',{exact:true}).fill('Порядок вызовов не задан, сумма равна 7.');
 await expect(page.getByText('Допустимый вывод 6')).toHaveCount(0);
 await expect(page.getByRole('button',{name:/Подсказка/})).toHaveCount(0);
 // Check the persisted draft independently of the accessible label.
 await expect.poll(()=>page.evaluate(()=>{
   const raw=localStorage.getItem('cpp-trainer:v1:session:exam:exam-2024-1');
   return raw?JSON.parse(raw).responses['e2024-v1-01']?.explanation:null;
 })).toBe('Порядок вызовов не задан, сумма равна 7.');
 await page.reload();
 await expect(page.getByLabel('Вывод программы',{exact:true})).toHaveValue('3217');
 await expect(page.getByLabel('Обоснование',{exact:true})).toHaveValue('Порядок вызовов не задан, сумма равна 7.');
 await page.getByRole('button',{name:'Далее →',exact:true}).click();
 await page.getByRole('radio',{name:/UB/}).check();
 await page.getByLabel('Обоснование',{exact:true}).fill('Чтение неинициализированного int.');
 await page.getByRole('button',{name:'Строка 3',exact:true}).click();
 await expect(page.getByRole('button',{name:'Строка 3',exact:true})).toHaveAttribute('aria-pressed','true');
 await expect(page.locator('.accepted-line')).toHaveCount(0);
 page.on('dialog',d=>d.accept());
 await page.getByRole('button',{name:'Сдать',exact:true}).click();
 await expect(page.locator('.accepted-line')).toHaveCount(1);
 await expect(page.getByText('Верных классификаций: 2/21.',{exact:false})).toBeVisible();
 await expect(page.getByTestId('exam-earned')).toHaveText('2');
 await expect(page.getByTestId('exam-pending')).toHaveText('1');
 await page.locator('.task-number').first().click();
 await expect(page.getByText('Допустимый вывод 6')).toBeVisible();
 await page.getByRole('button',{name:'Обоснование верно',exact:true}).click();
 await expect(page.locator('.task-number').first()).toHaveClass(/status-correct/);
 await expect(page.getByTestId('exam-earned')).toHaveText('2,5');
 await expect(page.getByTestId('exam-pending')).toHaveText('0,5');
 await expect(page.getByRole('status')).toHaveText('Верно (самопроверка)');
 await page.reload();
 await expect(page.getByTestId('exam-earned')).toHaveText('2,5');
});

test('2025 archived UB/RE exception is accepted without leaking answer',async({page})=>{
 await page.goto('exams/exam-2025-1/');
 await page.getByRole('button',{name:'Начать',exact:true}).click();
 await page.locator('.task-number').nth(11).click();
 await expect(page.getByText(/fsanitize=address/)).toBeVisible();
 await page.getByRole('radio',{name:/RE/}).check();
 await page.getByLabel('Обоснование',{exact:true}).fill('Удаление через базу без виртуального деструктора, ASan обнаруживает ошибку.');
 await expect(page.getByText(/по архивным критериям также/)).toHaveCount(0);
 page.on('dialog',d=>d.accept());
 await page.getByRole('button',{name:'Сдать',exact:true}).click();
 await expect(page.getByText(/по архивным критериям также RE/)).toBeVisible();
 await expect(page.getByText('Верных классификаций: 1/16.',{exact:false})).toBeVisible();
});

test('review mode checks immediately and does not overwrite timed exam drafts',async({page})=>{
 await page.goto('exams/exam-2024-1/');
 await page.getByRole('button',{name:'Начать',exact:true}).click();
 await page.getByRole('radio',{name:/OK/}).check();
 await page.getByLabel('Вывод программы',{exact:true}).fill('1237');
 await page.getByRole('link',{name:/Перейти в режим разбора/}).click();
 await expect(page.getByText(/Режим разбора · без таймера/)).toBeVisible();
 await expect(page.getByLabel('Оставшееся время')).toHaveCount(0);
 await expect(page.getByRole('radio',{name:/OK/})).not.toBeChecked();
 await page.getByRole('radio',{name:/OK/}).check();
 await page.getByLabel('Вывод программы',{exact:true}).fill('3217');
 await page.getByLabel('Обоснование',{exact:true}).fill('Порядок не задан.');
 await page.getByRole('button',{name:/Проверить/}).click();
 await expect(page.getByRole('status')).toHaveText('Требуется самопроверка');
 await page.getByRole('button',{name:'Обоснование верно',exact:true}).click();
 await expect(page.getByRole('status')).toHaveText('Верно (самопроверка)');
 await page.getByRole('link',{name:/Перейти в режим контрольной/}).click();
 await expect(page.getByLabel('Вывод программы',{exact:true})).toHaveValue('1237');
 await expect(page.getByLabel('Оставшееся время')).toBeVisible();
 await expect(page.getByText('Допустимый вывод 6')).toHaveCount(0);
});

test('missing explanation gets only automatic points and no pending credit',async({page})=>{
 await page.goto('exams/exam-2024-1/');
 await page.getByRole('button',{name:'Начать',exact:true}).click();
 await page.getByRole('radio',{name:/OK/}).check();
 await page.getByLabel('Вывод программы',{exact:true}).fill('1237');
 page.on('dialog',d=>d.accept());
 await page.getByRole('button',{name:'Сдать',exact:true}).click();
 await expect(page.getByTestId('exam-earned')).toHaveText('1,5');
 await expect(page.getByTestId('exam-pending')).toHaveText('0');
 await expect(page.getByRole('status')).toHaveText('Обоснование не предоставлено');
 await expect(page.getByRole('button',{name:'Обоснование верно',exact:true})).toHaveCount(0);
});
