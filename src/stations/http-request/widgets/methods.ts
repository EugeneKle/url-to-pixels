export type MethodProperty = 'safe' | 'idempotent' | 'body'

export interface MethodFacts {
  method: string
  safe: boolean
  idempotent: boolean
  /** request usually carries a body */
  body: boolean
  /** mini-markup, one line per property */
  why: Record<MethodProperty, string>
}

export const properties: { id: MethodProperty; question: string; hint: string }[] = [
  { id: 'safe', question: 'Безопасный?', hint: 'ничего не меняет на сервере' },
  { id: 'idempotent', question: 'Идемпотентный?', hint: 'повтор даёт тот же итог' },
  { id: 'body', question: 'Есть тело запроса?', hint: 'обычно, на практике' },
]

export const methods: MethodFacts[] = [
  {
    method: 'GET',
    safe: true,
    idempotent: true,
    body: false,
    why: {
      safe: 'Только читает: «дай страницу, дай список».',
      idempotent: 'Безопасный метод автоматически идемпотентен: читать можно сколько угодно.',
      body: 'Тела нет — параметры едут в URL (`?page=2`). `fetch` вообще не даст добавить тело к GET.',
    },
  },
  {
    method: 'POST',
    safe: false,
    idempotent: false,
    body: true,
    why: {
      safe: 'Создаёт что-то или запускает действие: заказ, платёж, письмо.',
      idempotent: 'Два одинаковых POST — два заказа. Поэтому браузер спрашивает «отправить форму повторно?».',
      body: 'Данные — в теле: JSON или форма.',
    },
  },
  {
    method: 'PUT',
    safe: false,
    idempotent: true,
    body: true,
    why: {
      safe: 'Меняет ресурс на сервере.',
      idempotent: '«Положи вот это целиком». Второй раз кладёт то же самое — итог не меняется.',
      body: 'В теле — новая версия ресурса целиком.',
    },
  },
  {
    method: 'PATCH',
    safe: false,
    idempotent: false,
    body: true,
    why: {
      safe: 'Меняет часть ресурса.',
      idempotent:
        'Не гарантирован. `{"name":"Аня"}` можно повторять, а `{"op":"increment"}` — нет, поэтому спецификация обещаний не даёт.',
      body: 'В теле — только то, что меняется.',
    },
  },
  {
    method: 'DELETE',
    safe: false,
    idempotent: true,
    body: false,
    why: {
      safe: 'Удаляет — это изменение.',
      idempotent: 'Удалить дважды — всё равно удалено. Второй ответ может быть `404`, но состояние сервера то же.',
      body: 'Что удалять, видно из URL (`/cart/items/5`). Тело формально разрешено, но почти не встречается.',
    },
  },
  {
    method: 'HEAD',
    safe: true,
    idempotent: true,
    body: false,
    why: {
      safe: 'Это GET, но сервер присылает только заголовки — например, узнать размер файла.',
      idempotent: 'Ничего не меняет, значит и повторять можно.',
      body: 'Тела нет ни в запросе, ни в ответе.',
    },
  },
]

export type Answers = Partial<Record<MethodProperty, boolean>>

export function isComplete(answers: Answers): boolean {
  return properties.every((property) => answers[property.id] !== undefined)
}

export function checkAnswers(facts: MethodFacts, answers: Answers): Record<MethodProperty, boolean> {
  return {
    safe: answers.safe === facts.safe,
    idempotent: answers.idempotent === facts.idempotent,
    body: answers.body === facts.body,
  }
}
