import { describe, expect, it } from 'vitest'
import { hasLoginFormErrors, validateEmail, validateLoginForm } from './loginValidation'

describe('loginValidation', () => {
  it('devuelve error cuando el correo está vacío o solo tiene espacios', () => {
    const errors = validateLoginForm('   ', 'ContrasenaDemo123!')

    expect(errors.email).toBe('El correo electrónico es obligatorio')
    expect(errors.password).toBeUndefined()
    expect(hasLoginFormErrors(errors)).toBe(true)
  })

  it('devuelve error cuando el correo no tiene un formato válido', () => {
    const errors = validateLoginForm('correo-sin-formato', 'ContrasenaDemo123!')

    expect(errors.email).toBe('Introduce un correo electrónico válido')
    expect(errors.password).toBeUndefined()
    expect(hasLoginFormErrors(errors)).toBe(true)
  })

  it('devuelve error cuando la contraseña está vacía', () => {
    const errors = validateLoginForm('usuario@kauroseguros.es', '')

    expect(errors.email).toBeUndefined()
    expect(errors.password).toBe('La contraseña es obligatoria')
    expect(hasLoginFormErrors(errors)).toBe(true)
  })

  it('devuelve errores en ambos campos cuando están vacíos simultáneamente', () => {
    const errors = validateLoginForm('', '')

    expect(errors).toEqual({
      email: 'El correo electrónico es obligatorio',
      password: 'La contraseña es obligatoria',
    })
    expect(hasLoginFormErrors(errors)).toBe(true)
  })

  it('no devuelve errores con credenciales válidas', () => {
    const errors = validateLoginForm(' usuario@kauroseguros.es ', 'ContrasenaDemo123!')

    expect(errors).toEqual({})
    expect(hasLoginFormErrors(errors)).toBe(false)
  })

  it('validateEmail valida vacío, formato inválido y correo válido', () => {
    expect(validateEmail('')).toBe('El correo electrónico es obligatorio')
    expect(validateEmail('   ')).toBe('El correo electrónico es obligatorio')
    expect(validateEmail('correo-sin-formato')).toBe('Introduce un correo electrónico válido')
    expect(validateEmail(' usuario@kauroseguros.es ')).toBeUndefined()
  })
})
