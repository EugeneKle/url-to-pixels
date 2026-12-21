import type { SorterCategory, SorterItem } from './widgets/sorter'

export const addressCategories: SorterCategory[] = [
  { id: 'public', label: 'Публичный', color: 'phase-network' },
  { id: 'internal', label: 'Непубличный', color: 'tertiary' },
]

export const addressItems: SorterItem[] = [
  {
    id: '192-168',
    label: '`192.168.1.15`',
    answer: 'internal',
    explain: 'Диапазон `192.168.0.0/16` — классика домашнего Wi-Fi. В интернете таких адресов нет.',
  },
  {
    id: '8-8-8-8',
    label: '`8.8.8.8`',
    answer: 'public',
    explain: 'Публичный DNS-сервер Google. Доступ к нему может ограничить сеть.',
  },
  {
    id: 'loopback',
    label: '`127.0.0.1`',
    answer: 'internal',
    explain: 'Это адрес обратной петли (loopback). Пакет остаётся на твоём устройстве. Такой адрес не относится к частным диапазонам.',
  },
  {
    id: '172-217',
    label: '`172.217.16.14`',
    answer: 'public',
    explain: 'Ловушка: внутренний диапазон — только `172.16.x.x`–`172.31.x.x`. `172.217` — публичный адрес Google.',
  },
  {
    id: '10-0',
    label: '`10.0.0.7`',
    answer: 'internal',
    explain: 'Весь `10.x.x.x` — внутренний. Его любят офисы и облака: в нём 16 млн адресов.',
  },
  {
    id: '172-20',
    label: '`172.20.3.4`',
    answer: 'internal',
    explain: '`172.20` попадает в `172.16`–`172.31` — внутренний диапазон. Часто встречается в сетях Docker.',
  },
  {
    id: '1-1-1-1',
    label: '`1.1.1.1`',
    answer: 'public',
    explain: 'Публичный DNS-сервер Cloudflare — его специально сделали легко запоминаемым.',
  },
  {
    id: 'ipv6',
    label: '`2001:4860:4860::8888`',
    answer: 'public',
    explain: 'Тот же DNS Google, но по IPv6. В IPv6 адресов хватает, и устройства обычно получают публичные адреса без NAT.',
  },
]
