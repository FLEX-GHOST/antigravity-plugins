/**
 * Theme Customizer JavaScript
 * Handles theme switching and layout direction (LTR/RTL) functionality
 * Simplified version for demo purposes only
 */

;(function () {
  'use strict'

  const root = document.documentElement
  const layoutPath = (root.getAttribute('data-layout-path') || 'dashboard-default').replace(/[\/\s]/g, '').trim()
  const themeKey = `${layoutPath}-theme`
  const directionKey = `${layoutPath}-direction`

  // Theme resolution function (same logic as main.js)
  function resolveTheme(theme) {
    const layoutConfig = window.THEME_CONFIG && window.THEME_CONFIG[layoutPath] ? window.THEME_CONFIG[layoutPath] : null

    if (theme === 'system') {
      if (layoutConfig && layoutConfig.system) {
        const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches
        return prefersDark ? layoutConfig.system.dark : layoutConfig.system.light
      }
      // Fallback for layouts without system config
      if (layoutConfig) {
        const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches
        return prefersDark ? layoutConfig.dark || 'dark' : layoutConfig.light || 'light'
      }
      // Final fallback
      return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
    }

    // Check if layout has theme mapping
    if (layoutConfig) {
      return layoutConfig[theme] || theme || layoutConfig.default || 'light'
    }

    return theme
  }

  // Simple theme and direction management
  function changeTheme(theme) {
    if (!theme) return

    // Resolve the theme based on layout configuration
    const finalTheme = resolveTheme(theme)

    root.setAttribute('data-theme', finalTheme)
    localStorage.setItem(themeKey, theme) // Store original selection, not resolved theme
    updateThemeButtons()

    // Sync with main.js dropdown elements if they exist
    syncWithMainDropdowns(theme)

    // Update notification badge
    updateCustomizerNotification()
  }

  // Sync with main.js theme dropdowns
  function syncWithMainDropdowns(themeValue) {
    document.querySelectorAll('[data-theme-value]').forEach(btn => {
      const isActive = btn.getAttribute('data-theme-value') === themeValue
      btn.classList.toggle('dropdown-active', isActive)
      btn.setAttribute('aria-pressed', isActive)
    })

    // Toggle icon visibility for main.js dropdowns
    const activeBtn = document.querySelector(`[data-theme-value="${themeValue}"]`)
    const iconName = activeBtn?.getAttribute('data-icon') || 'sun-moon'
    document.querySelectorAll('.theme-icon').forEach(iconEl => {
      if (iconEl.classList.contains(`icon-[tabler--${iconName}]`)) {
        iconEl.classList.remove('hidden')
      } else {
        iconEl.classList.add('hidden')
      }
    })
  }

  function changeDirection(direction) {
    if (!direction || (direction !== 'ltr' && direction !== 'rtl')) return

    root.setAttribute('dir', direction)
    localStorage.setItem(directionKey, direction)
    updateDirectionButtons()

    // Update notification badge
    updateCustomizerNotification()
  }

  function updateThemeButtons() {
    const storedTheme = localStorage.getItem(themeKey)
    const appliedTheme = root.getAttribute('data-theme')

    // Determine which theme should show as active
    let activeTheme = storedTheme
    if (!storedTheme) {
      // No stored theme - use layout default
      const layoutConfig =
        window.THEME_CONFIG && window.THEME_CONFIG[layoutPath] ? window.THEME_CONFIG[layoutPath] : null
      activeTheme = layoutConfig ? layoutConfig.default : 'light'
    } else if (storedTheme === 'system') {
      // System theme - show system as active
      activeTheme = root.getAttribute('data-theme') || 'light'
    } else if (appliedTheme) {
      // Find which button corresponds to the applied theme
      const themeButtons = document.querySelectorAll('.theme-btn')
      const matchingButton = Array.from(themeButtons).find(btn => btn.dataset.theme === appliedTheme)
      activeTheme = matchingButton ? appliedTheme : storedTheme
    }

    document.querySelectorAll('.theme-btn').forEach(btn => {
      const btnTheme = btn.getAttribute('data-theme')
      const isActive = btnTheme === activeTheme
      btn.classList.toggle('theme-active', isActive)
    })
  }

  function updateDirectionButtons() {
    const currentDirection = localStorage.getItem(directionKey) || 'ltr'

    document.querySelectorAll('.direction-btn').forEach(btn => {
      const btnDirection = btn.getAttribute('data-direction')
      const isActive = btnDirection === currentDirection
      btn.classList.toggle('direction-active', isActive)
    })
  }

  function resetToDefaults() {
    changeTheme('system')
    changeDirection('ltr')
    localStorage.removeItem(themeKey)
    localStorage.removeItem(directionKey)
    updateCustomizerNotification()
  }

  // Check if any changes have been made from defaults and update notification badge
  function updateCustomizerNotification() {
    const resetBtn = document.getElementById('reset-customizer')
    if (!resetBtn) return

    const currentTheme = localStorage.getItem(themeKey)
    const currentDirection = localStorage.getItem(directionKey) || 'ltr'

    // Check if there are any changes from defaults
    // Default theme is 'system' (or no localStorage entry)
    // Default direction is 'ltr'
    const hasThemeChanges = currentTheme && currentTheme !== 'system'
    const hasDirectionChanges = currentDirection !== 'ltr'
    const hasChanges = hasThemeChanges || hasDirectionChanges

    // Toggle the update-customizer class on the reset button
    resetBtn.classList.toggle('update-customizer', hasChanges)
  }

  // Refresh customizer UI - exposed globally for external calls
  function refreshThemeCustomizer() {
    updateThemeButtons()
    updateDirectionButtons()
    updateCustomizerNotification()
  }

  // Initialize when DOM is ready
  function init() {
    // Apply saved settings (using 'system' as default theme to match main.js)
    const savedTheme = localStorage.getItem(themeKey) || 'system'
    const savedDirection = localStorage.getItem(directionKey) || 'ltr'

    changeTheme(savedTheme)
    changeDirection(savedDirection)

    // Theme button event listeners
    document.querySelectorAll('.theme-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        const theme = btn.getAttribute('data-theme')
        if (theme) changeTheme(theme)
      })
    })

    // Direction button event listeners
    document.querySelectorAll('.direction-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        const direction = btn.getAttribute('data-direction')
        if (direction) changeDirection(direction)
      })
    })

    // Reset button event listener
    const resetBtn = document.getElementById('reset-customizer')
    if (resetBtn) {
      resetBtn.addEventListener('click', resetToDefaults)
    }

    // Initial notification badge update
    updateCustomizerNotification()

    // Periodic UI refresh to ensure consistency
    setInterval(refreshThemeCustomizer, 1000)
  }

  // Initialize when DOM is ready
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init)
  } else {
    init()
  }

  // Global functions for compatibility
  window.changeTheme = changeTheme
  window.changeDirection = changeDirection
  window.refreshThemeCustomizer = refreshThemeCustomizer
})()
