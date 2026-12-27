'use client'

import { createStore } from './store'

export type ChatMessage = {
  id: string
  from: 'user' | 'manager'
  text: string
  at: number
  orderNumber?: string
}

type ChatState = {
  messages: ChatMessage[]
}

const initialChat = (): ChatState => ({
  messages: [
    {
      id: 'welcome',
      from: 'manager',
      text: 'Здравствуйте! Напишите нам, если нужно уточнить наличие, сроки доставки или статус заказа.',
      at: Date.now() - 1000 * 60 * 15,
    },
  ],
})

export const chatStore = createStore<ChatState>('amina-chat', initialChat)

export const useChat = chatStore.use

const uid = () => Math.random().toString(36).slice(2, 10)

export function sendChatMessage(text: string, orderNumber?: string) {
  const clean = text.trim()
  if (!clean) return
  const msg: ChatMessage = {
    id: uid(),
    from: 'user',
    text: clean,
    at: Date.now(),
    ...(orderNumber ? { orderNumber } : {}),
  }
  chatStore.set((s) => ({ messages: [...s.messages, msg] }))

  // Мягкий автоответ менеджера для демонстрации живого чата
  setTimeout(() => {
    const low = clean.toLowerCase()
    let reply = 'Спасибо за обращение! Менеджер получил сообщение и ответит в ближайшее время.'
    if (low.includes('статус') || orderNumber) {
      reply = orderNumber
        ? `По заказу ${orderNumber} всё проверили, он уже в работе. Обновим статус, как только появятся новости по отгрузке.`
        : 'Заказ в обработке. Подскажите номер заказа, если нужно уточнить детали по отгрузке.'
    } else if (low.includes('счет') || low.includes('счёт') || low.includes('оплат')) {
      reply = 'Счёт на оплату доступен прямо на странице заказа. Если нужны дополнительные документы, отправлю сюда.'
    } else if (low.includes('достав') || low.includes('адрес')) {
      reply = 'По доставке в точку выдачи согласуем удобное время накануне выезда машины. Самовывоз в Гродно работает в будни с 8:30 до 17:00.'
    }
    chatStore.set((s) => ({
      messages: [
        ...s.messages,
        {
          id: uid(),
          from: 'manager',
          text: reply,
          at: Date.now(),
          ...(orderNumber ? { orderNumber } : {}),
        },
      ],
    }))
  }, 650)
}
