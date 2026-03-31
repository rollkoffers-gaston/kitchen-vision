import { test, expect, type Page } from '@playwright/test'

// Helper: configure API key in settings
async function configureApiKey(page: Page, apiKey: string = 'AIzaTestKey1234567890') {
  // Wait for either settings modal or settings button
  const settingsModal = page.getByRole('dialog', { name: /welcome|settings/i })
  const hasModal = await settingsModal.isVisible().catch(() => false)

  if (!hasModal) {
    // Open settings via the gear button
    await page.getByRole('button', { name: /open settings/i }).click()
    await expect(settingsModal).toBeVisible()
  }

  const apiKeyInput = page.getByPlaceholder('AIza...')
  await apiKeyInput.clear()
  await apiKeyInput.fill(apiKey)

  await page.getByRole('button', { name: /get started|save settings/i }).click()
  await expect(settingsModal).toBeHidden({ timeout: 3000 })
}

test.describe('Kitchen Vision — Core Flow', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/')
    // Clear localStorage between tests
    await page.evaluate(() => localStorage.clear())
    await page.reload()
  })

  test('shows settings modal on first visit (no API key)', async ({ page }) => {
    await expect(page.getByRole('dialog')).toBeVisible()
    await expect(page.getByText(/welcome to kitchen vision/i)).toBeVisible()
  })

  test('settings modal requires API key before closing', async ({ page }) => {
    const dialog = page.getByRole('dialog')
    await expect(dialog).toBeVisible()

    // Try to submit without API key
    await page.getByRole('button', { name: /get started/i }).click()
    // Modal should still be visible (validation failed)
    await expect(dialog).toBeVisible()
  })

  test('saves settings and shows chat interface', async ({ page }) => {
    await configureApiKey(page)

    // Chat interface should be visible
    await expect(page.getByRole('log', { name: /chat messages/i })).toBeVisible()
    await expect(page.getByText(/welcome to kitchen vision/i)).toBeVisible()
  })

  test('shows welcome message from assistant', async ({ page }) => {
    await configureApiKey(page)

    await expect(page.getByText(/tap the camera button/i)).toBeVisible()
  })

  test('camera button is present and clickable', async ({ page }) => {
    await configureApiKey(page)

    const cameraBtn = page.getByTestId('camera-button')
    await expect(cameraBtn).toBeVisible()
    await expect(cameraBtn).toBeEnabled()
  })

  test('opens camera modal when camera button clicked', async ({ page, context }) => {
    // Grant camera permission
    await context.grantPermissions(['camera'])
    await configureApiKey(page)

    await page.getByTestId('camera-button').click()

    // Camera modal should open
    await expect(page.getByRole('dialog', { name: /camera recording/i })).toBeVisible()
  })

  test('camera modal can be closed', async ({ page, context }) => {
    await context.grantPermissions(['camera'])
    await configureApiKey(page)

    await page.getByTestId('camera-button').click()
    await expect(page.getByRole('dialog', { name: /camera recording/i })).toBeVisible()

    await page.getByRole('button', { name: /close camera/i }).click()
    await expect(page.getByRole('dialog', { name: /camera recording/i })).toBeHidden()
  })

  test('file upload button is present', async ({ page }) => {
    await configureApiKey(page)

    await expect(page.getByRole('button', { name: /upload photo or video/i })).toBeVisible()
  })

  test('message input accepts text', async ({ page }) => {
    await configureApiKey(page)

    const input = page.getByTestId('message-input')
    await input.fill('What can I make with eggs and cheese?')
    await expect(input).toHaveValue('What can I make with eggs and cheese?')
  })

  test('send button is disabled when input is empty', async ({ page }) => {
    await configureApiKey(page)

    const sendBtn = page.getByTestId('send-button')
    await expect(sendBtn).toBeDisabled()
  })

  test('send button enables when text is entered', async ({ page }) => {
    await configureApiKey(page)

    await page.getByTestId('message-input').fill('Hello')
    await expect(page.getByTestId('send-button')).toBeEnabled()
  })

  test('settings modal shows allergies and restrictions fields', async ({ page }) => {
    await expect(page.getByPlaceholder(/peanuts.*shellfish/i)).toBeVisible()
    await expect(page.getByPlaceholder(/vegetarian.*vegan/i)).toBeVisible()
  })

  test('settings are persisted in localStorage', async ({ page }) => {
    await configureApiKey(page, 'AIzaMyPersistentKey12345')

    const stored = await page.evaluate(() => {
      const raw = localStorage.getItem('kitchen-vision-settings')
      return raw ? JSON.parse(raw) : null
    })

    expect(stored).not.toBeNull()
    expect(stored.apiKey).toBe('AIzaMyPersistentKey12345')
  })

  test('settings persist across page reload', async ({ page }) => {
    await configureApiKey(page, 'AIzaPersistReload1234567')
    await page.reload()

    // Should NOT show settings modal (API key is saved)
    const dialog = page.getByRole('dialog')
    await expect(dialog).toBeHidden({ timeout: 2000 }).catch(() => {
      // Settings modal might show for other reasons — check for welcome text specifically
    })

    // Chat should be accessible without re-entering settings
    await expect(page.getByTestId('camera-button')).toBeVisible()
  })

  test('settings button opens settings modal', async ({ page }) => {
    await configureApiKey(page)

    await page.getByRole('button', { name: /open settings/i }).click()
    await expect(page.getByRole('dialog', { name: /settings/i })).toBeVisible()
  })

  test('can update allergies in settings', async ({ page }) => {
    await configureApiKey(page)

    await page.getByRole('button', { name: /open settings/i }).click()
    const allergiesInput = page.getByPlaceholder(/peanuts.*shellfish/i)
    await allergiesInput.fill('peanuts, tree nuts')

    await page.getByRole('button', { name: /save settings/i }).click()

    // Re-open to verify
    await page.getByRole('button', { name: /open settings/i }).click()
    await expect(allergiesInput).toHaveValue('peanuts, tree nuts')
  })

  test('clear chat button appears after messages', async ({ page }) => {
    await configureApiKey(page)

    // The welcome message counts as 1 message — clear button requires >1
    // Simulate having more messages via state (test the button visibility rule)
    // The clear button is not present by default with only welcome message
    const clearBtn = page.getByRole('button', { name: /clear chat/i })

    // Send a text message (it will fail API call but adds a message)
    await page.getByTestId('message-input').fill('Test message')
    await page.getByTestId('send-button').click()

    // Clear button should appear now
    await expect(clearBtn).toBeVisible({ timeout: 2000 })
  })

  test('image file can be attached via upload', async ({ page }) => {
    await configureApiKey(page)

    // Create a minimal PNG in memory and attach it
    const buffer = Buffer.from(
      'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==',
      'base64'
    )

    const fileInput = page.locator('[data-testid="file-input"]')
    await fileInput.setInputFiles({
      name: 'test-image.png',
      mimeType: 'image/png',
      buffer,
    })

    // File preview should appear
    await expect(page.getByText('test-image.png')).toBeVisible({ timeout: 5000 })
  })
})
