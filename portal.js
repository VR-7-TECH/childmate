'use strict'
;(() => {
  const origin = 'https://childmate-kuntloor-a5md.onrender.com'
  const params = new URLSearchParams(location.search)
  const staff = params.get('for') === 'staff'
  const alerts = staff && params.get('open') === 'alerts'
  const destination = alerts ? 'Website alerts' : staff ? 'Staff dashboard' : 'Parent portal'
  const route = alerts ? '/?for=staff&open=alerts' : staff ? '/?for=staff' : '/?for=parent'
  // No credentials, invitation fragments or user-supplied redirects pass through this page.
  if (location.hash) history.replaceState(null, '', location.pathname + route.slice(1))
  const control = document.getElementById('control')
  const status = document.getElementById('status')
  const detail = document.getElementById('detail')
  document.getElementById('destination').textContent = destination
  document.title = destination + ' | Childmate Play School'

  const visible = () => document.visibilityState === 'visible' && !document.prerendering
  let run = null
  let started = false

  function stop(title, message, label = 'Try again') {
    const current = run
    run = null
    if (current) {
      clearTimeout(current.next)
      clearTimeout(current.deadline)
      clearTimeout(current.hint)
      current.request?.abort()
    }
    document.body.classList.remove('checking')
    status.textContent = title
    detail.textContent = message
    control.textContent = label
  }

  async function check(current) {
    if (run !== current || !visible()) return
    const request = current.request = new AbortController()
    const timer = setTimeout(() => request.abort(), 8500)
    try {
      const response = await fetch(origin + '/readyz', {
        mode: 'cors', credentials: 'omit', cache: 'no-store', referrerPolicy: 'no-referrer',
        redirect: 'error', signal: request.signal
      })
      if (response.status === 200 && !response.redirected &&
          /^text\/plain(?:;|$)/i.test(response.headers.get('content-type') || '') &&
          (await response.text()).trim() === 'Ready' && !request.signal.aborted &&
          run === current && visible() && Date.now() < current.until) {
        location.replace(origin + route)
        return
      }
    } catch {
      // Waking servers can time out or reply with a gateway page. Retry only this read.
    } finally {
      clearTimeout(timer)
      current.request = null
    }
    if (run !== current || !visible()) return
    current.next = setTimeout(() => check(current), current.delay)
    current.delay = Math.min(current.delay * 2, 12000)
  }

  function start() {
    if (run || !visible() || window.top !== window) return
    started = true
    control.hidden = false
    if (!navigator.onLine) {
      stop('You’re offline', 'Check your internet connection, then try again.')
      return
    }
    const current = run = { delay: 1500, until: Date.now() + 110000 }
    document.body.classList.add('checking')
    control.textContent = 'Stop waiting'
    status.textContent = 'Checking the connection…'
    detail.textContent = 'The sign-in page will open automatically when it’s ready. This can take a minute.'
    current.hint = setTimeout(() => {
      status.textContent = 'Still connecting…'
      detail.textContent = 'The portal is taking longer than usual. You can keep waiting or come back later.'
    }, 16000)
    current.deadline = setTimeout(() => stop('We couldn’t reach the portal',
      'Please try again in a few minutes. For urgent help, call the school office.'), 110000)
    check(current)
  }

  const pause = () => {
    if (run) stop('Connection paused', 'Resume when you’re ready to open the portal.', 'Resume')
  }
  control.addEventListener('click', () => run ? pause() : start())
  window.addEventListener('pagehide', pause)
  window.addEventListener('offline', () => {
    if (run) stop('You’re offline', 'Check your internet connection, then try again.')
  })
  document.addEventListener('visibilitychange', () => {
    if (!visible()) pause()
    else if (!started) start()
  })
  if (window.top !== window) {
    stop('Open the school website', 'Choose School home and open the portal in a separate tab.')
    document.querySelectorAll('a').forEach(link => link.target = '_blank')
  } else start()
})()
