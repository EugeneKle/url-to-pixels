import { mdiConsole } from '@mdi/js'
import type { CheatSection } from '@/cheatsheet/types'

export const commands: CheatSection = {
  id: 'commands',
  title: 'Команды терминала',
  icon: mdiConsole,
  color: 'secondary',
  stations: ['dns', 'ip', 'tls', 'http-request'],
  summary: 'Скопировал — вставил — посмотрел. Windows: PowerShell',
  blocks: [
    {
      kind: 'commands',
      title: 'curl — HTTP',
      items: [
        { title: 'Весь разговор', unix: 'curl -v https://example.com -o /dev/null', windows: 'curl.exe -v https://example.com -o NUL', text: '`>` — запрос, `<` — ответ, `*` — соединение и TLS' },
        { title: 'Только заголовки (HEAD)', unix: 'curl -sI https://example.com', windows: 'curl.exe -sI https://example.com', text: 'статус и заголовки ответа' },
        { title: 'Пойти за редиректами', unix: 'curl -sIL http://github.com', windows: 'curl.exe -sIL http://github.com', text: 'покажет каждый ответ цепочки' },
        {
          title: 'Время по фазам',
          unix: 'curl -s -o /dev/null -w "dns %{time_namelookup}s  connect %{time_connect}s  tls %{time_appconnect}s  ttfb %{time_starttransfer}s  total %{time_total}s\\n" https://example.com',
          windows: 'curl.exe -s -o NUL -w "dns %{time_namelookup}s  connect %{time_connect}s  tls %{time_appconnect}s  ttfb %{time_starttransfer}s  total %{time_total}s\\n" https://example.com',
          text: 'каждое число — время от старта до конца фазы',
        },
        { title: 'Проверить CORS-заголовки', unix: 'curl -sI -H "Origin: https://example.org" https://api.github.com', windows: 'curl.exe -sI -H "Origin: https://example.org" https://api.github.com', text: 'ищи `access-control-allow-origin`' },
      ],
    },
    {
      kind: 'commands',
      title: 'DNS',
      items: [
        { title: 'Адрес по имени', unix: 'dig example.com', windows: 'Resolve-DnsName example.com', text: 'A-запись и TTL' },
        { title: 'Коротко и IPv6', unix: 'dig +short AAAA example.com', windows: 'nslookup -type=AAAA example.com', text: 'только адреса' },
        { title: 'Спросить конкретный резолвер', unix: 'dig @1.1.1.1 example.com', windows: 'nslookup example.com 1.1.1.1', text: 'мимо резолвера провайдера' },
        { title: 'Весь путь от корня', unix: 'dig +trace example.com', windows: '', text: 'корень → TLD → авторитетный сервер' },
        { title: 'Почтовые серверы', unix: 'dig +short MX gmail.com', windows: 'nslookup -type=MX gmail.com', text: 'MX с приоритетами' },
        {
          title: 'Сбросить DNS-кэш ОС',
          unix: 'sudo resolvectl flush-caches',
          windows: 'ipconfig /flushdns',
          text: 'Linux с systemd-resolved. macOS: `sudo dscacheutil -flushcache; sudo killall -HUP mDNSResponder`',
        },
      ],
    },
    {
      kind: 'commands',
      title: 'IP и TCP',
      items: [
        { title: 'Маршрут до сервера', unix: 'traceroute example.com', windows: 'tracert example.com', text: 'строка = роутер (hop); `* * *` — не ответил' },
        { title: 'Пинг (ICMP)', unix: 'ping -c 4 1.1.1.1', windows: 'ping 1.1.1.1', text: 'RTT до сервера; некоторые серверы на ping не отвечают' },
        { title: 'Открыт ли TCP-порт', unix: 'nc -vz example.com 443', windows: 'Test-NetConnection example.com -Port 443', text: 'проходит ли TCP-рукопожатие' },
      ],
    },
    {
      kind: 'commands',
      title: 'TLS',
      items: [
        {
          title: 'Рукопожатие и сертификат',
          unix: 'openssl s_client -connect example.com:443 -servername example.com </dev/null',
          windows: 'openssl s_client -connect example.com:443 -servername example.com',
          text: 'цепочка, версия TLS, `Verify return code`. Windows: Git Bash, выход — Ctrl+C',
        },
        {
          title: 'Кому выдан и до какого числа',
          unix: 'openssl s_client -connect example.com:443 -servername example.com </dev/null 2>/dev/null | openssl x509 -noout -subject -issuer -dates',
          text: 'subject, issuer, notBefore, notAfter',
        },
      ],
    },
  ],
}
