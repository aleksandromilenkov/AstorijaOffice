'use client'

import { useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import Box from '@mui/material/Box'
import Stack from '@mui/material/Stack'
import Typography from '@mui/material/Typography'
import IconButton from '@mui/material/IconButton'
import Button from '@mui/material/Button'
import TextField from '@mui/material/TextField'
import InputBase from '@mui/material/InputBase'
import CircularProgress from '@mui/material/CircularProgress'
import CloseRoundedIcon from '@mui/icons-material/CloseRounded'
import SendRoundedIcon from '@mui/icons-material/SendRounded'
import PhoneRoundedIcon from '@mui/icons-material/PhoneRounded'
import MailOutlineRoundedIcon from '@mui/icons-material/MailOutlineRounded'
import ArrowForwardRoundedIcon from '@mui/icons-material/ArrowForwardRounded'
import Logo from '@/components/brand/Logo'
import { company } from '@/content'
import { createClient } from '@/lib/supabase/client'
import { categoryPath } from '@/lib/seo'
import { trackOrder } from '@/app/sledenje/actions'
import { ORDER_STATUSES, statusLabel } from '@/lib/orderStatus'
import { ACE_GREETING, ACE_NAME, ACE_TOPICS, matchTopic } from '@/data/aceBot'
import { ViberIcon } from './ViberIcon'

const TYPING_MS = 450
const topicById = Object.fromEntries(ACE_TOPICS.map((t) => [t.id, t]))


/**
 * "Прашај го Аце" chat panel: prepared answers behind buttons, plus a text
 * box that routes typed questions by keyword (see data/aceBot.js). No AI and
 * no server calls, except loading the categories and checking an order.
 *
 * Stays mounted after the first open, so the conversation survives closing
 * and reopening the panel and moving between pages.
 */
export default function AceChat({ open, onClose, compact }) {
  const [messages, setMessages] = useState([{ id: 0, from: 'ace', kind: 'greeting' }])
  // Message ids, unique within this chat (the scroll anchoring looks them up).
  // A per-chat counter, not a module one: a module counter restarts when the
  // code is reloaded and would hand out ids that already exist.
  const lastId = useRef(0)
  const add = (fields) => {
    const message = { id: ++lastId.current, ...fields }
    setMessages((list) => [...list, message])
  }
  const [typing, setTyping] = useState(false)
  const [input, setInput] = useState('')
  const [categories, setCategories] = useState(null)
  const listRef = useRef(null)
  const inputRef = useRef(null)
  const timers = useRef([])

  // Categories for the "Производи и цени" answer (loaded once).
  useEffect(() => {
    let cancelled = false
    createClient()
      .from('categories')
      .select('name,slug')
      .order('created_at', { ascending: false })
      .then(({ data }) => {
        if (!cancelled) setCategories(data ?? [])
      })
    return () => {
      cancelled = true
    }
  }, [])

  useEffect(() => () => timers.current.forEach(clearTimeout), [])

  // Scrolling: while Аце is "typing", show the bottom (question + dots).
  // When an answer arrives, put the question that led to it at the top, so
  // the answer reads from the top down and the "Друго прашање?" buttons are
  // further down, not the other way round.
  useEffect(() => {
    const list = listRef.current
    if (!list || !open) return
    const last = messages[messages.length - 1]
    if (typing || last.from === 'user') {
      list.scrollTop = list.scrollHeight
      return
    }
    if (last.kind === 'greeting') {
      list.scrollTop = 0
      return
    }
    const previous = messages[messages.length - 2]
    const anchorId = previous?.from === 'user' ? previous.id : last.id
    const anchor = list.querySelector(`[data-msg-id="${anchorId}"]`)
    if (anchor) list.scrollTop = anchor.offsetTop - 12
  }, [messages, typing, open])

  // Phones: the chat covers the screen, so the page behind must not scroll.
  useEffect(() => {
    if (!open || !compact) return undefined
    const previous = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = previous
    }
  }, [open, compact])

  // Desktop: put the cursor in the text box. Phones: don't pop the keyboard up.
  useEffect(() => {
    if (open && !compact) inputRef.current?.focus()
  }, [open, compact])

  function reply(message) {
    setTyping(true)
    timers.current.push(
      setTimeout(() => {
        setTyping(false)
        add(message)
      }, TYPING_MS),
    )
  }

  function askTopic(topic) {
    add({ from: 'user', text: topic.label })
    reply({ from: 'ace', kind: 'topic', topicId: topic.id })
  }

  function onSubmit(event) {
    event.preventDefault()
    const text = input.trim().slice(0, 200)
    if (!text || typing) return
    setInput('')
    add({ from: 'user', text })
    const topic = matchTopic(text)
    reply(topic ? { from: 'ace', kind: 'topic', topicId: topic.id } : { from: 'ace', kind: 'fallback', query: text })
  }

  function onTracked(result) {
    add({ from: 'ace', kind: 'track-result', result })
  }

  // Phones: the panel covers the page, so close it when a link is followed.
  const onNavigate = () => {
    if (compact) onClose()
  }

  const last = messages[messages.length - 1]

  return (
    <Box
      role="dialog"
      aria-label={`Прашај го ${ACE_NAME}`}
      className="ace-panel"
      onKeyDown={(e) => {
        if (e.key === 'Escape') onClose()
      }}
      sx={{
        display: open ? 'flex' : 'none',
        flexDirection: 'column',
        position: 'fixed',
        zIndex: 1300,
        bgcolor: 'background.paper',
        overflow: 'hidden',
        ...(compact
          ? { inset: 0 }
          : {
              right: 24,
              bottom: 96,
              width: 380,
              height: 'min(600px, calc(100vh - 130px))',
              borderRadius: 4,
              boxShadow: '0 30px 70px -20px rgba(20,22,26,0.45), 0 0 0 1px rgba(20,22,26,0.06)',
            }),
      }}
    >
      {/* Header */}
      <Stack
        direction="row"
        spacing={1.5}
        sx={{
          alignItems: 'center',
          px: 2,
          py: 1.5,
          color: '#fff',
          backgroundImage: 'linear-gradient(135deg, #d71f2b, #9e0f19)',
          flexShrink: 0,
        }}
      >
        <Box sx={{ position: 'relative', display: 'flex' }}>
          <Logo variant="mark" tone="mono" height={40} title="" />
          <Box
            sx={{
              position: 'absolute',
              right: -1,
              bottom: -1,
              width: 12,
              height: 12,
              borderRadius: '50%',
              bgcolor: '#22c55e',
              border: '2px solid #b3121d',
            }}
          />
        </Box>
        <Box sx={{ flex: 1, minWidth: 0 }}>
          <Typography sx={{ fontWeight: 800, fontSize: '1.05rem', lineHeight: 1.2 }}>
            Прашај го {ACE_NAME}
          </Typography>
          <Typography sx={{ fontSize: '0.78rem', opacity: 0.85 }}>Автоматски помошник · одговара веднаш</Typography>
        </Box>
        <IconButton component="a" href={company.phones[0].href} aria-label={`Јави се: ${company.phones[0].text}`} sx={{ color: '#fff' }}>
          <PhoneRoundedIcon />
        </IconButton>
        <IconButton onClick={onClose} aria-label="Затвори го разговорот" sx={{ color: '#fff' }}>
          <CloseRoundedIcon />
        </IconButton>
      </Stack>

      {/* Messages */}
      <Box
        ref={listRef}
        aria-live="polite"
        // position: relative → bubbles' offsetTop is measured from this list
        sx={{ position: 'relative', flex: 1, overflowY: 'auto', px: 2, py: 2, bgcolor: '#f6f6f7', display: 'flex', flexDirection: 'column', gap: 1.25 }}
      >
        {messages.map((m) =>
          m.from === 'user' ? (
            <UserBubble key={m.id} id={m.id} text={m.text} />
          ) : (
            <AceBubble key={m.id} id={m.id}>
              <AceMessage message={m} categories={categories} onTracked={onTracked} onNavigate={onNavigate} />
            </AceBubble>
          ),
        )}
        {typing ? <TypingBubble /> : null}
        {!typing && last.from === 'ace' ? (
          <QuickReplies
            heading={last.kind === 'greeting' ? null : 'Друго прашање?'}
            onPick={askTopic}
          />
        ) : null}
      </Box>

      {/* Text box */}
      <Box
        component="form"
        onSubmit={onSubmit}
        sx={{
          display: 'flex',
          alignItems: 'center',
          gap: 1,
          px: 1.5,
          py: 1.25,
          borderTop: '1px solid',
          borderColor: 'divider',
          flexShrink: 0,
          bgcolor: 'background.paper',
        }}
      >
        <InputBase
          inputRef={inputRef}
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Напишете прашање…"
          inputProps={{ maxLength: 200, 'aria-label': `Прашање за ${ACE_NAME}` }}
          sx={{ flex: 1, px: 1.5, py: 0.75, borderRadius: 999, bgcolor: '#f1f1f3', fontSize: '0.95rem' }}
        />
        <IconButton
          type="submit"
          aria-label="Испрати"
          disabled={!input.trim() || typing}
          sx={{
            color: '#fff',
            bgcolor: 'primary.main',
            '&:hover': { bgcolor: 'primary.dark' },
            '&.Mui-disabled': { bgcolor: 'grey.300', color: '#fff' },
          }}
        >
          <SendRoundedIcon fontSize="small" />
        </IconButton>
      </Box>
    </Box>
  )
}

/* ---------- bubbles ---------- */

function AceBubble({ id, children }) {
  return (
    <Box
      className="ace-msg"
      data-msg-id={id}
      sx={{
        alignSelf: 'flex-start',
        maxWidth: '88%',
        bgcolor: 'background.paper',
        borderRadius: '4px 16px 16px 16px',
        px: 1.75,
        py: 1.25,
        boxShadow: '0 1px 2px rgba(20,22,26,0.08)',
        fontSize: '0.92rem',
        lineHeight: 1.5,
        '& p': { m: 0 },
        '& p + p, & p + ol, & ol + p': { mt: 1 },
      }}
    >
      {children}
    </Box>
  )
}

function UserBubble({ id, text }) {
  return (
    <Box
      className="ace-msg"
      data-msg-id={id}
      sx={{
        alignSelf: 'flex-end',
        maxWidth: '80%',
        bgcolor: 'primary.main',
        color: '#fff',
        borderRadius: '16px 4px 16px 16px',
        px: 1.75,
        py: 1,
        fontSize: '0.92rem',
        lineHeight: 1.45,
        overflowWrap: 'anywhere',
      }}
    >
      {text}
    </Box>
  )
}

function TypingBubble() {
  return (
    <Box
      className="ace-msg"
      aria-label={`${ACE_NAME} пишува`}
      sx={{
        alignSelf: 'flex-start',
        display: 'flex',
        gap: 0.6,
        bgcolor: 'background.paper',
        borderRadius: '4px 16px 16px 16px',
        px: 2,
        py: 1.5,
        boxShadow: '0 1px 2px rgba(20,22,26,0.08)',
      }}
    >
      {[0, 1, 2].map((i) => (
        <Box
          key={i}
          className="ace-dot"
          style={{ animationDelay: `${i * 0.15}s` }}
          sx={{ width: 7, height: 7, borderRadius: '50%', bgcolor: 'grey.500' }}
        />
      ))}
    </Box>
  )
}

function QuickReplies({ heading, onPick }) {
  return (
    <Box className="ace-msg" sx={{ mt: 0.5 }}>
      {heading ? (
        <Typography sx={{ fontSize: '0.78rem', color: 'text.secondary', fontWeight: 600, mb: 0.75, ml: 0.25 }}>
          {heading}
        </Typography>
      ) : null}
      <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.75 }}>
        {ACE_TOPICS.map((topic) => (
          <Box
            key={topic.id}
            component="button"
            type="button"
            onClick={() => onPick(topic)}
            sx={{
              font: 'inherit',
              fontSize: '0.85rem',
              fontWeight: 600,
              cursor: 'pointer',
              color: 'primary.main',
              bgcolor: 'background.paper',
              border: '1.5px solid',
              borderColor: 'rgba(215,31,43,0.35)',
              borderRadius: 999,
              px: 1.5,
              py: 0.6,
              transition: 'background-color 0.2s ease, color 0.2s ease, border-color 0.2s ease',
              '&:hover, &:focus-visible': { bgcolor: 'primary.main', color: '#fff', borderColor: 'primary.main' },
            }}
          >
            <span aria-hidden style={{ marginRight: 6 }}>
              {topic.emoji}
            </span>
            {topic.label}
          </Box>
        ))}
      </Box>
    </Box>
  )
}

/* ---------- answer content ---------- */

function AceMessage({ message, categories, onTracked, onNavigate }) {
  if (message.kind === 'greeting') {
    return ACE_GREETING.map((line) => <p key={line}>{line}</p>)
  }

  if (message.kind === 'fallback') {
    return (
      <>
        <p>Немам подготвен одговор на ова, но можам да ве упатам:</p>
        <LinkButtons
          links={[{ label: `Пребарај „${message.query}“ во продавницата`, href: `/prodavnica?q=${encodeURIComponent(message.query)}` }]}
          onNavigate={onNavigate}
        />
        <p>Или прашајте нè директно:</p>
        <Contacts />
      </>
    )
  }

  if (message.kind === 'track-result') {
    const { result } = message
    if (!result.ok) return <p>{result.error}</p>
    const { order } = result
    return (
      <>
        <p>
          Нарачка <b>#{String(order.code ?? '').toUpperCase()}</b>: <b>{statusLabel(order.status)}</b>
        </p>
        <p>{ORDER_STATUSES[order.status]?.customer}</p>
        <LinkButtons links={[{ label: 'Детали за нарачката', href: '/sledenje' }]} onNavigate={onNavigate} />
      </>
    )
  }

  const answer = topicById[message.topicId]?.answer
  if (!answer) return null
  return (
    <>
      {answer.text?.map((line) => <p key={line}>{line}</p>)}
      {answer.steps ? (
        <Box component="ol" sx={{ m: 0, mt: 0.75, pl: 2.5, '& li + li': { mt: 0.5 } }}>
          {answer.steps.map((step) => (
            <li key={step}>{step}</li>
          ))}
        </Box>
      ) : null}
      {answer.categories ? <CategoryLinks categories={categories} onNavigate={onNavigate} /> : null}
      {answer.links ? <LinkButtons links={answer.links} onNavigate={onNavigate} /> : null}
      {answer.track ? <TrackForm onTracked={onTracked} /> : null}
      {answer.contacts ? <Contacts /> : null}
      {answer.after ? <Box component="p" sx={{ mt: 1, color: 'text.secondary', fontSize: '0.85rem' }}>{answer.after}</Box> : null}
    </>
  )
}

function LinkButtons({ links, onNavigate }) {
  return (
    <Stack spacing={0.75} sx={{ mt: 1 }}>
      {links.map((link) => (
        <Button
          key={link.href}
          {...(link.external
            ? { component: 'a', href: link.href, target: '_blank', rel: 'noopener' }
            : { component: Link, href: link.href, onClick: onNavigate })}
          variant="outlined"
          size="small"
          endIcon={<ArrowForwardRoundedIcon />}
          sx={{ justifyContent: 'space-between', textTransform: 'none', fontWeight: 700, borderRadius: 2, textAlign: 'left' }}
        >
          {link.label}
        </Button>
      ))}
    </Stack>
  )
}

function CategoryLinks({ categories, onNavigate }) {
  if (categories === null) return <CircularProgress size={18} sx={{ mt: 1 }} />
  if (categories.length === 0) return null
  return (
    <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.75, mt: 1 }}>
      {categories.map((category) => (
        <Box
          key={category.slug}
          component={Link}
          href={categoryPath(category.slug)}
          onClick={onNavigate}
          sx={{
            fontSize: '0.82rem',
            fontWeight: 600,
            color: 'text.primary',
            textDecoration: 'none',
            bgcolor: '#f1f1f3',
            borderRadius: 1.5,
            px: 1.25,
            py: 0.5,
            '&:hover': { bgcolor: 'rgba(215,31,43,0.1)', color: 'primary.main' },
          }}
        >
          {category.name}
        </Box>
      ))}
    </Box>
  )
}

function Contacts() {
  const items = [
    { label: company.phones[0].text, href: company.phones[0].href, icon: <PhoneRoundedIcon fontSize="small" />, bg: '#1f9d55' },
    { label: 'Viber', href: `viber://chat?number=${encodeURIComponent(company.viber)}`, icon: <ViberIcon size={18} />, bg: '#7360f2' },
    { label: 'Е-пошта', href: `mailto:${company.email}`, icon: <MailOutlineRoundedIcon fontSize="small" />, bg: '#3b4252' },
  ]
  return (
    <>
      <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.75, mt: 1 }}>
        {items.map((item) => (
          <Button
            key={item.label}
            component="a"
            href={item.href}
            size="small"
            startIcon={item.icon}
            sx={{
              color: '#fff',
              bgcolor: item.bg,
              textTransform: 'none',
              fontWeight: 700,
              borderRadius: 999,
              px: 1.5,
              '&:hover': { bgcolor: item.bg, filter: 'brightness(1.1)' },
            }}
          >
            {item.label}
          </Button>
        ))}
      </Box>
      <Box component="p" sx={{ mt: 1, fontSize: '0.8rem', color: 'text.secondary' }}>
        Други броеви:{' '}
        {company.phones.slice(1).map((phone, i) => (
          <span key={phone.href}>
            {i > 0 ? ', ' : ''}
            <Box component="a" href={phone.href} sx={{ color: 'inherit', fontWeight: 600 }}>
              {phone.text}
            </Box>
          </span>
        ))}
      </Box>
    </>
  )
}

function TrackForm({ onTracked }) {
  const [code, setCode] = useState('')
  const [phone, setPhone] = useState('')
  const [busy, setBusy] = useState(false)

  async function onSubmit(event) {
    event.preventDefault()
    if (busy) return
    setBusy(true)
    try {
      onTracked(await trackOrder(code, phone))
    } catch {
      onTracked({ ok: false, error: 'Моментално не можеме да ја провериме нарачката. Обидете се повторно.' })
    } finally {
      setBusy(false)
    }
  }

  return (
    <Stack component="form" onSubmit={onSubmit} spacing={1} sx={{ mt: 1.25 }}>
      <TextField
        size="small"
        label="Број на нарачка"
        placeholder="пр. 0E0C4F3B"
        value={code}
        onChange={(e) => setCode(e.target.value)}
        slotProps={{ htmlInput: { maxLength: 12, autoCapitalize: 'characters', spellCheck: false } }}
      />
      <TextField
        size="small"
        label="Телефон од нарачката"
        placeholder="07X-XXX-XXX"
        value={phone}
        onChange={(e) => setPhone(e.target.value)}
        slotProps={{ htmlInput: { inputMode: 'tel', maxLength: 15 } }}
      />
      <Button
        type="submit"
        variant="contained"
        size="small"
        disabled={busy || !code.trim() || !phone.trim()}
        sx={{ textTransform: 'none', fontWeight: 700, borderRadius: 2 }}
      >
        {busy ? <CircularProgress size={18} color="inherit" /> : 'Провери'}
      </Button>
    </Stack>
  )
}
