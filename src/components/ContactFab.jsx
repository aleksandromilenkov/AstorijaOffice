'use client'

import { useState } from 'react'
import { usePathname } from 'next/navigation'
import Box from '@mui/material/Box'
import Fab from '@mui/material/Fab'
import useMediaQuery from '@mui/material/useMediaQuery'
import CloseRoundedIcon from '@mui/icons-material/CloseRounded'
import AceChat from '@/components/ace/AceChat'
import AceIcon from '@/components/ace/AceIcon'
import { ACE_NAME } from '@/data/aceBot'

const HIDDEN_ON = ['/admin', '/kosnicka']

/**
 * Floating chat button: opens "Прашај го Аце" (components/ace/AceChat).
 * Hidden in the admin panel and on the cart page (it would cover "Купи").
 */
export default function ContactFab() {
  const pathname = usePathname() ?? ''
  const [open, setOpen] = useState(false)
  // The chat is created on first open and then kept, so the conversation
  // survives closing it and moving between pages.
  const [started, setStarted] = useState(false)
  const compact = useMediaQuery('(max-width:599.95px)')
  if (HIDDEN_ON.some((p) => pathname.startsWith(p))) return null

  const toggle = () => {
    setStarted(true)
    setOpen((v) => !v)
  }

  return (
    <>
      {started ? <AceChat open={open} onClose={() => setOpen(false)} compact={compact} /> : null}

      <Box
        sx={{
          position: 'fixed',
          right: { xs: 16, md: 24 },
          bottom: { xs: 16, md: 24 },
          zIndex: 1200,
          display: 'flex',
          alignItems: 'center',
          gap: 1.25,
        }}
      >
        {/* Desktop: a label next to the button, so people know who's there */}
        {!open ? (
          <Box
            component="button"
            type="button"
            onClick={toggle}
            className="ace-label"
            sx={{
              display: { xs: 'none', md: 'flex' },
              alignItems: 'center',
              gap: 1,
              font: 'inherit',
              fontSize: '0.9rem',
              fontWeight: 700,
              cursor: 'pointer',
              color: 'text.primary',
              bgcolor: 'background.paper',
              border: 0,
              borderRadius: 999,
              pl: 0.75,
              pr: 2,
              py: 0.75,
              boxShadow: '0 8px 24px -10px rgba(20,22,26,0.35), 0 0 0 1px rgba(20,22,26,0.06)',
              '&:hover': { color: 'primary.main' },
            }}
          >
            <Box
              component="span"
              sx={{
                width: 30,
                height: 30,
                borderRadius: '50%',
                display: 'grid',
                placeItems: 'center',
                backgroundImage: 'linear-gradient(135deg, #d71f2b, #b3121d)',
              }}
            >
              <AceIcon size={18} />
            </Box>
            Прашај го {ACE_NAME}
            <span className="ace-wave" aria-hidden>
              👋
            </span>
          </Box>
        ) : null}

        <Fab
          aria-label={open ? 'Затвори го разговорот' : `Прашај го ${ACE_NAME}`}
          aria-expanded={open}
          onClick={toggle}
          sx={{
            color: '#fff',
            // Phones: the open chat fills the screen and has its own ✕
            display: open && compact ? 'none' : 'inline-flex',
            '&::before': open
              ? {}
              : {
                  content: '""',
                  position: 'absolute',
                  inset: 0,
                  borderRadius: '50%',
                  bgcolor: '#d71f2b',
                  zIndex: -1,
                  animation: 'a-pulse-ring 2.6s cubic-bezier(0.16, 1, 0.3, 1) 1.5s infinite',
                },
            '& svg': { transition: 'transform 0.35s cubic-bezier(0.34, 1.56, 0.64, 1)' },
            '&[aria-expanded="true"] svg': { transform: 'rotate(90deg)' },
            backgroundImage: 'linear-gradient(135deg, #d71f2b, #b3121d)',
            boxShadow: '0 10px 28px -8px rgba(215,31,43,0.7)',
          }}
        >
          {open ? <CloseRoundedIcon /> : <AceIcon size={28} />}
        </Fab>
      </Box>
    </>
  )
}
