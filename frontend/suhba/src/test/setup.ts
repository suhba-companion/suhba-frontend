import '@testing-library/jest-dom'
import i18n from '../i18n'

// The suite asserts on German copy, and happy-dom reports an en-US navigator,
// so the detected language is pinned here rather than left to the environment.
await i18n.changeLanguage('de')
