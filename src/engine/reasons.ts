import type { ErrorVerdict } from './types';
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

export const ceReasons = [
  {id:'ambiguous-overload',label:'Неоднозначный выбор перегрузки'},
  {id:'no-matching-overload',label:'Нет подходящей перегрузки'},
  {id:'template-deduction-failure',label:'Невозможно вывести параметры шаблона'},
  {id:'template-instantiation-error',label:'Ошибка при инстанцировании шаблона'},
  {id:'invalid-specialization',label:'Некорректная специализация шаблона'},
  {id:'access-violation',label:'Недоступный private / protected член'},
  {id:'deleted-function',label:'Вызов удалённой функции'},
  {id:'no-default-constructor',label:'Нет доступного конструктора по умолчанию'},
  {id:'invalid-conversion',label:'Недопустимое преобразование типов'},
  {id:'invalid-reference-binding',label:'Недопустимое связывание ссылки'},
  {id:'const-violation',label:'Нарушение const-корректности'},
  {id:'ambiguous-base',label:'Неоднозначный базовый подобъект'},
  {id:'ambiguous-member',label:'Неоднозначный поиск члена класса'},
  {id:'abstract-class',label:'Попытка создать объект абстрактного класса'},
  {id:'invalid-override',label:'Некорректное переопределение virtual-метода'},
  {id:'multiple-final-overriders',label:'Несколько конечных переопределителей'},
  {id:'invalid-final',label:'Нарушение ограничения final'},
  {id:'name-not-found',label:'Имя не найдено в данной области видимости'},
  {id:'redefinition',label:'Недопустимое повторное определение'},
  {id:'incomplete-type',label:'Недопустимое использование неполного типа'},
  {id:'syntax-error',label:'Синтаксическая ошибка'},
  {id:'narrowing-conversion',label:'Сужающее преобразование в списке инициализации'},
  {id:'invalid-operator',label:'Недопустимое применение или объявление оператора'},
  {id:'uninitialized-reference',label:'Ссылка не инициализирована'},
  {id:'nonstatic-member',label:'Обращение к нестатическому члену без объекта'},
  {id:'static-member-initializer',label:'Инициализация статического поля в списке конструктора'},
  {id:'invalid-static-initializer',label:'Недопустимая инициализация статического поля в классе'},
  {id:'static-method-cv',label:'Статический метод объявлен с const / volatile'},
  {id:'nonconstant-template-argument',label:'Аргумент шаблона не является константным выражением'},
  {id:'explicit-constructor',label:'Недопустимое использование explicit-конструктора'},
  {id:'uninitialized-const-object',label:'Константный объект не инициализирован'},
  {id:'return-type-mismatch',label:'Несовместимый возвращаемый тип виртуального метода'},
  {id:'static-assert',label:'Невыполненный static_assert'},
] as const;

// RE is abnormal termination with defined behavior, not UB that happens to crash.
export const reReasons = [
  {id:'uncaught-exception',label:'Необработанное исключение'},
  {id:'noexcept-violation',label:'Исключение покидает noexcept-функцию'},
  {id:'exception-during-unwinding',label:'Исключение из деструктора при раскрутке стека'},
  {id:'bad-cast',label:'Необработанное std::bad_cast'},
  {id:'bad-typeid',label:'Необработанное std::bad_typeid'},
  {id:'bad-alloc',label:'Необработанное std::bad_alloc'},
  {id:'out-of-range-exception',label:'Необработанное std::out_of_range'},
  {id:'terminate',label:'Явный вызов std::terminate'},
  {id:'abort',label:'Явный вызов std::abort'},
  {id:'assertion-failure',label:'Невыполненный активный assert'},
] as const;

export const reasonCatalog = {UB:ubReasons, CE:ceReasons, RE:reReasons};
export function reasonsFor(verdict:ErrorVerdict):readonly {id:string;label:string}[]{return reasonCatalog[verdict];}
export function isKnownReason(id:string,verdict:ErrorVerdict='UB'){return reasonsFor(verdict).some(r=>r.id===id);}
export function reasonLabel(id:string,verdict:ErrorVerdict='UB'){return reasonsFor(verdict).find(r=>r.id===id)?.label??id;}
