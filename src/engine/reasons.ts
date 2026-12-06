// Shared list for every problem: the options never reveal the expected verdict.
export const ubReasons = [
  {id:'double-free',label:'Повторное освобождение памяти'},
  {id:'use-after-free',label:'Обращение к освобождённой памяти'},
  {id:'dangling-reference',label:'Использование висячей ссылки или указателя'},
  {id:'uninitialized-read',label:'Чтение неинициализированного значения'},
  {id:'invalid-delete',label:'Некорректный delete / delete[]'},
  {id:'nonvirtual-destructor',label:'Удаление через базовый указатель без виртуального деструктора'},
  {id:'invalid-downcast',label:'Некорректное нисходящее преобразование'},
  {id:'out-of-bounds',label:'Выход за границы объекта или массива'},
  {id:'null-dereference',label:'Недопустимое разыменование nullptr'},
  {id:'signed-overflow',label:'Знаковое целочисленное переполнение'},
  {id:'division-by-zero',label:'Деление целого числа на ноль'},
  {id:'invalid-shift',label:'Недопустимый битовый сдвиг'},
  {id:'unsequenced',label:'Конфликт неупорядоченных вычислений'},
  {id:'invalid-lifetime',label:'Обращение вне времени жизни объекта'},
  {id:'const-modification',label:'Изменение действительно константного объекта'},
  {id:'pure-virtual-call',label:'Недопустимый вызов чисто виртуальной функции'},
  {id:'missing-return',label:'Выход из функции с ненулевым типом результата без return'},
  {id:'invalid-pointer-arithmetic',label:'Недопустимая арифметика указателей'},
  {id:'invalid-aliasing',label:'Доступ через недопустимый тип'},
  {id:'invalid-iterator',label:'Использование инвалидированного итератора'},
] as const;
export function isKnownReason(id:string){return ubReasons.some(r=>r.id===id);}
export function reasonLabel(id:string){return ubReasons.find(r=>r.id===id)?.label??id;}
