import Box from '@mui/material/Box'
import Stack from '@mui/material/Stack'
import Typography from '@mui/material/Typography'
import Button from '@mui/material/Button'
import PhoneRoundedIcon from '@mui/icons-material/PhoneRounded'
import MailOutlineRoundedIcon from '@mui/icons-material/MailOutlineRounded'
import PrintOutlinedIcon from '@mui/icons-material/PrintOutlined'
import { ViberIcon } from '@/components/ace/ViberIcon'
import { company } from '@/content'
import { CUSTOM_PRINT } from '@/data/categoryPages'

const viberHref = `viber://chat?number=${encodeURIComponent(company.viber)}`

function ContactButtons({ dark }) {
  return (
    <Stack direction="row" sx={{ flexWrap: 'wrap', gap: 1, justifyContent: { md: 'flex-end' } }}>
      <Button
        component="a"
        href={company.phones[0].href}
        startIcon={<PhoneRoundedIcon />}
        variant="contained"
        sx={{ textTransform: 'none', fontWeight: 700, borderRadius: 999, bgcolor: '#1f9d55', '&:hover': { bgcolor: '#1a8a4a' } }}
      >
        {company.phones[0].text}
      </Button>
      <Button
        component="a"
        href={viberHref}
        startIcon={<ViberIcon size={18} />}
        variant="contained"
        sx={{ textTransform: 'none', fontWeight: 700, borderRadius: 999, bgcolor: '#7360f2', '&:hover': { bgcolor: '#6350e0' } }}
      >
        Viber
      </Button>
      <Button
        component="a"
        href={`mailto:${company.email}`}
        startIcon={<MailOutlineRoundedIcon />}
        variant="outlined"
        sx={{
          textTransform: 'none',
          fontWeight: 700,
          borderRadius: 999,
          ...(dark ? { color: '#fff', borderColor: 'rgba(255,255,255,0.4)' } : {}),
        }}
      >
        Е-пошта
      </Button>
    </Stack>
  )
}

/**
 * "We also print to order — call / Viber / e-mail and we agree on a price."
 *
 * variant="full"     dark block (category pages, empty search results)
 * variant="compact"  light strip above the shop's product grid
 * title / text default to the general "printed to order" message.
 */
export default function CustomPrintCTA({
  variant = 'full',
  title = CUSTOM_PRINT.title,
  text = CUSTOM_PRINT.text,
  sx,
}) {
  if (variant === 'compact') {
    return (
      <Box
        sx={{
          p: { xs: 2, md: 2.5 },
          borderRadius: 3,
          border: '1px solid',
          borderColor: 'rgba(215,31,43,0.2)',
          bgcolor: 'rgba(215,31,43,0.04)',
          display: 'grid',
          gap: 2,
          gridTemplateColumns: { xs: '1fr', md: 'auto 1fr auto' },
          alignItems: 'center',
          ...sx,
        }}
      >
        <Box
          sx={{
            display: { xs: 'none', md: 'grid' },
            placeItems: 'center',
            width: 48,
            height: 48,
            borderRadius: '50%',
            bgcolor: 'primary.main',
            color: '#fff',
          }}
        >
          <PrintOutlinedIcon />
        </Box>
        <Box>
          <Typography sx={{ fontWeight: 800 }}>{title}</Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mt: 0.25, lineHeight: 1.55 }}>
            {text}
          </Typography>
        </Box>
        <ContactButtons />
      </Box>
    )
  }

  return (
    <Box
      sx={{
        p: { xs: 3, md: 4 },
        borderRadius: 4,
        color: '#fff',
        backgroundImage: 'linear-gradient(135deg, #1d2024, #2b3036)',
        display: 'grid',
        gap: 2,
        gridTemplateColumns: { xs: '1fr', md: '1.4fr 1fr' },
        alignItems: 'center',
        ...sx,
      }}
    >
      <Box>
        <Typography variant="h5" component="h2" sx={{ fontWeight: 800 }}>
          {title}
        </Typography>
        <Typography sx={{ mt: 1, opacity: 0.85, lineHeight: 1.6 }}>{text}</Typography>
      </Box>
      <ContactButtons dark />
    </Box>
  )
}
