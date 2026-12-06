import {test,expect} from '@playwright/test';

test('mixed practice hides mechanism and archive wording before checking',async({page})=>{
 await page.goto('train/all/');
 await page.getByRole('button',{name:/^Задача 7:/}).click();
 await expect(page.getByRole('heading',{name:'КР 2024, вариант 1, задача 11-1'})).toBeVisible();
 await expect(page.getByText('Задача 11, пункт 1. Объясните выбор каждой перегрузки.')).toHaveCount(0);
 await expect(page.getByTestId('problem-topic')).toHaveCount(0);
 await expect(page.getByTestId('problem-prompt')).toHaveCount(0);
 await page.getByRole('radio',{name:/OK/}).check();
 await page.getByLabel('Вывод программы',{exact:true}).fill('2\n3\n1\n3\n');
 await page.getByLabel('Обоснование',{exact:true}).fill('Выбор функций зависит от аргументов.');
 await page.getByRole('button',{name:/Проверить/}).click();
 await expect(page.getByTestId('problem-topic')).toHaveText('Шаблоны');
});

test('training preserves ABI and flags but does not disclose observed result',async({page})=>{
 await page.goto('train/all/');
 await page.getByRole('button',{name:/^Задача 17:/}).click();
 await expect(page.getByTestId('problem-prompt')).toContainText('GCC/Clang x86-64 ABI');
 await page.getByRole('button',{name:/^Задача 23:/}).click();
 await expect(page.getByTestId('problem-prompt')).toContainText('g++ -O2');
 await expect(page.getByTestId('problem-prompt')).not.toContainText('бесконечно');
 await page.getByRole('button',{name:/^Задача 50:/}).click();
 await expect(page.getByTestId('problem-prompt')).toContainText('-fsanitize=address');
});

test('archive review retains its original question',async({page})=>{
 await page.goto('exams/exam-2024-1/review/');
 await expect(page.getByTestId('problem-prompt')).toContainText('все возможные порядки вызовов');
 await page.goto('exams/exam-2024-2/');
 await page.getByRole('button',{name:'Начать',exact:true}).click();
 await expect(page.getByTestId('problem-prompt')).toContainText('цикл работает бесконечно');
});
