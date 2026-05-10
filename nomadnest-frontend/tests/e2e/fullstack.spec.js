import { test, expect } from '@playwright/test'

test('user can log in and open the main dashboard sections', async ({ page }) => {
  await page.goto('/login')

  await page.getByLabel('Institutional Email').fill('student@college.edu')
  await page.getByLabel('Password').fill('Password123!')
  await page.getByRole('button', { name: /log in/i }).click()

  await expect(page).toHaveURL(/\/dashboard|\/discover/)
  await expect(page.getByText('Find matches for')).toBeVisible()
  await expect(page.getByText('Neha Patel')).toBeVisible()

  await page.goto('/requests')
  await expect(page.getByRole('button', { name: /Incoming/i })).toBeVisible()
  await expect(page.getByText('Rohan Mehta')).toBeVisible()

  await page.goto('/messages')
  await expect(page.getByPlaceholder('Type a message...')).toBeVisible()
  await expect(page.getByText('Train tickets booked')).toBeVisible()

  await page.getByPlaceholder('Type a message...').fill('Looking forward to it!')
  await page.getByRole('button').filter({ has: page.locator('svg') }).last().click()
  await expect(page.getByText('Looking forward to it!')).toBeVisible()

  await page.goto('/trips')
  await expect(page.getByText('Total Trips')).toBeVisible()
  await expect(page.getByText('Mumbai')).toBeVisible()

  await page.goto('/profile')
  await expect(page.getByText('Profile Completion')).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Aarav Sharma' })).toBeVisible()

  await page.goto('/settings/account')
  await expect(page.getByRole('heading', { name: 'Change Password' })).toBeVisible()
  await expect(page.getByRole('button', { name: /Annual Re-verification/i })).toBeVisible()

  await page.goto('/settings/safety')
  await expect(page.getByRole('heading', { name: 'Emergency Contact' })).toBeVisible()
  await expect(page.getByRole('button', { name: /Safety Guidelines/i })).toBeVisible()
})

test('admin can log in and load moderation screens', async ({ page }) => {
  await page.goto('/admin')

  await page.getByPlaceholder('admin@nomadnest.com').fill('nomadadmin@gmail.com')
  await page.locator('input[type="password"]').fill('admin@2026')
  await page.getByRole('button', { name: /access admin panel/i }).click()

  await expect(page).toHaveURL(/\/admin\/dashboard/)
  await expect(page.getByRole('heading', { name: 'Pending ID Reviews' })).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Open Reports' })).toBeVisible()

  await page.getByRole('button', { name: /Verifications/i }).click()
  await expect(page.getByText('Annual Re-verification').or(page.getByText('Initial Verification'))).toBeVisible()

  await page.getByRole('button', { name: /All Students/i }).click()
  await expect(page.getByText('Aarav Sharma')).toBeVisible()

  await page.getByRole('button', { name: /Reports/i }).click()
  await expect(page.getByText('Harassment')).toBeVisible()
})
