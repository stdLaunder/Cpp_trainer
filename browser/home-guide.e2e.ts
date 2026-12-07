import {test,expect} from '@playwright/test';

test('home explains all modes, verdicts and local progress',async({page})=>{
 await page.goto('./');
 const modes=page.getByRole('region',{name:'Выбери режим'});
 for(const [name,path] of [['Конструктор тренировок','train/custom/'],['Адаптивная тренировка','train/adaptive/'],['По темам','train/'],['Все задачи','train/all/'],['Архив контрольных','exams/'],['Прогресс','statistics/']]){
  const link=modes.getByRole('link',{name:new RegExp('^'+name)});
  await expect(link).toBeVisible();
  expect(await link.getAttribute('href')).toMatch(new RegExp('/'+path+'$'));
 }
 const guide=page.getByRole('region',{name:'Как пользоваться тренажёром'});
 await expect(guide).toBeVisible();
 for(const verdict of ['Undefined Behavior','Compilation Error','Runtime Error'])await expect(guide.getByText(verdict,{exact:false})).toBeVisible();
 await expect(guide.getByText(/Свободный текст не оценивается автоматически/)).toBeVisible();
 await guide.getByText('Как проходят контрольные и начисляются баллы?',{exact:true}).click();
 await expect(guide.getByText(/Таймер не останавливается/)).toBeVisible();
 await expect(guide.getByText(/тренировочная шкала/)).toBeVisible();
 await guide.getByText('Как настроить свою тренировку?',{exact:true}).click();
 await expect(guide.getByText(/обязательное развёрнутое обоснование/)).toBeVisible();
 await expect(page.getByText(/не синхронизируются между устройствами/)).toBeVisible();
 await modes.getByRole('link',{name:/^Конструктор тренировок/}).click();
 await expect(page.getByTestId('builder-available')).toBeVisible();
});

test('student guide fits a narrow mobile viewport',async({page})=>{
 await page.setViewportSize({width:360,height:800});
 await page.goto('./');
 await page.getByText('Как проходят контрольные и начисляются баллы?',{exact:true}).click();
 await expect(page.getByText(/Таймер не останавливается/)).toBeVisible();
 expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(360);
});
