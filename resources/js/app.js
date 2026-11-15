import Alpine from 'alpinejs'

Alpine.data('alert', function () {
  return {
    isVisible: false,
    dismiss() {
      this.isVisible = false
    },
    init() {
      setTimeout(() => {
        this.isVisible = true
      }, 80)
      setTimeout(() => {
        this.dismiss()
      }, 5000)
    },
  }
})

Alpine.data('authWelcomeToast', function () {
  return {
    visible: false,
    init() {
      requestAnimationFrame(() => {
        this.visible = true
      })

      if (
        this.$el.dataset.authStage === 'password-changed' &&
        !window.matchMedia('(prefers-reduced-motion: reduce)').matches
      ) {
        const colors = ['#f5bd4f', '#8b5cf6', '#ec4899', '#38bdf8', '#34d399']
        const confetti = document.createElement('div')
        confetti.className = 'auth-confetti'
        confetti.setAttribute('aria-hidden', 'true')

        for (let index = 0; index < 34; index += 1) {
          const piece = document.createElement('span')
          piece.className = 'auth-confetti__piece'
          piece.style.setProperty('--x', `${Math.random() * 100}%`)
          piece.style.setProperty('--drift', `${Math.round(Math.random() * 180 - 90)}px`)
          piece.style.setProperty('--rotation', `${Math.round(Math.random() * 900 - 450)}deg`)
          piece.style.setProperty('--delay', `${Math.round(Math.random() * 450)}ms`)
          piece.style.backgroundColor = colors[index % colors.length]
          confetti.append(piece)
        }

        document.body.append(confetti)
        setTimeout(() => confetti.remove(), 2600)
      }

      setTimeout(() => this.dismiss(), 6000)
    },
    dismiss() {
      this.visible = false
    },
  }
})

Alpine.data('copyText', function () {
  return {
    copied: false,
    copyFailed: false,
    timeoutId: null,
    async copy(value) {
      try {
        if (navigator.clipboard?.writeText) {
          await navigator.clipboard.writeText(value.trim())
        } else {
          const field = document.createElement('textarea')
          field.value = value.trim()
          field.setAttribute('readonly', '')
          field.style.position = 'fixed'
          field.style.opacity = '0'
          document.body.append(field)
          field.select()
          const didCopy = document.execCommand('copy')
          field.remove()
          if (!didCopy) throw new Error('Clipboard copy failed')
        }

        this.copied = true
        this.copyFailed = false
      } catch {
        this.copied = false
        this.copyFailed = true
      }

      clearTimeout(this.timeoutId)
      this.timeoutId = setTimeout(() => {
        this.copied = false
        this.copyFailed = false
      }, 2200)
    },
  }
})

Alpine.data('themeToggle', function () {
  return {
    theme: 'light',
    init() {
      this.theme = this.$el.dataset.initialTheme || 'light'
    },
    toggle() {
      const next = this.theme === 'dark' ? 'light' : 'dark'
      this.theme = next
      document.documentElement.setAttribute('data-theme', next)
      document.cookie = `app_theme=${next}; path=/; max-age=${60 * 60 * 24 * 365}; samesite=lax`
    },
  }
})

Alpine.start()
