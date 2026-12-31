import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import '@testing-library/jest-dom'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import ExecutionForm from '../ExecutionForm'
import Executions from '../Executions'
import { api } from '@/lib/api'

jest.mock('@/lib/api', () => ({
  api: {
    executions: {
      peekAll: jest.fn(() => null),
      getAll: jest.fn(),
      getById: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
    },
    settingsOptions: {
      getAll: jest.fn(() => Promise.resolve([])),
    },
  },
}))

jest.mock('@/hooks/use-toast', () => ({
  useToast: () => ({
    toast: jest.fn(),
  }),
}))

jest.mock('@/hooks/use-form-autosave', () => ({
  useFormAutosave: () => ({
    formData: {},
    setFormData: jest.fn(),
    clearDraft: jest.fn(),
    loadDraft: jest.fn(() => null),
  }),
}))

// jsdom does not implement pointer capture / scrollIntoView needed by Radix Select
beforeAll(() => {
  Element.prototype.hasPointerCapture = jest.fn(() => false)
  Element.prototype.setPointerCapture = jest.fn()
  Element.prototype.releasePointerCapture = jest.fn()
  Element.prototype.scrollIntoView = jest.fn()
})

describe('Execution Temlik status', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    ;(api.settingsOptions.getAll as jest.Mock).mockResolvedValue([])
  })

  it('shows Temlik option in ExecutionForm (create) and allows selecting it', async () => {
    render(
      <MemoryRouter initialEntries={['/executions/new']}>
        <Routes>
          <Route path="/executions/new" element={<ExecutionForm />} />
        </Routes>
      </MemoryRouter>
    )

    const statusLabel = screen.getByText('Durum *')
    const statusTrigger = statusLabel.closest('.space-y-2')?.querySelector('button[role="combobox"]') as HTMLElement
    expect(statusTrigger).toBeTruthy()

    fireEvent.click(statusTrigger)
    const temlikOption = await screen.findByRole('option', { name: 'Temlik' })
    expect(temlikOption).toBeInTheDocument()

    fireEvent.click(temlikOption)
    expect(statusTrigger).toHaveTextContent('Temlik')
  })

  it('loads and displays Temlik status in ExecutionForm (edit)', async () => {
    ;(api.executions.getById as jest.Mock).mockResolvedValue({
      id: 'exec-1',
      client_id: 'c1',
      client_name: 'Alacaklı A',
      defendant: 'Borçlu B',
      execution_office: 'İstanbul 1. İcra',
      execution_number: '2026/100',
      status: 'Temlik',
      execution_type: 'İlamsız Fatura',
      start_date: '2026-01-01',
      office_archive_no: '',
      iletisim_acik: null,
      version: 1,
    })

    render(
      <MemoryRouter initialEntries={['/executions/exec-1/edit']}>
        <Routes>
          <Route path="/executions/:id/edit" element={<ExecutionForm />} />
        </Routes>
      </MemoryRouter>
    )

    const statusLabel = screen.getByText('Durum *')
    const statusTrigger = statusLabel.closest('.space-y-2')?.querySelector('button[role="combobox"]') as HTMLElement
    await waitFor(() => {
      expect(statusTrigger).toHaveTextContent('Temlik')
    })
  })

  it('shows Temlik in Executions status filter and filters matching rows', async () => {
    ;(api.executions.getAll as jest.Mock).mockResolvedValue([
      {
        id: 'exec-1',
        client_id: 'c1',
        client_name: 'Alacaklı Temlik',
        defendant: 'Borçlu 1',
        execution_office: 'İstanbul 1. İcra',
        execution_number: '2026/101',
        status: 'Temlik',
        execution_type: 'İlamsız Fatura',
        start_date: '2026-01-01',
        office_archive_no: '',
        version: 1,
      },
      {
        id: 'exec-2',
        client_id: 'c2',
        client_name: 'Alacaklı Derdest',
        defendant: 'Borçlu 2',
        execution_office: 'Ankara 2. İcra',
        execution_number: '2026/202',
        status: 'Derdest',
        execution_type: 'İlamsız Fatura',
        start_date: '2026-01-02',
        office_archive_no: '',
        version: 1,
      },
    ])

    render(
      <MemoryRouter initialEntries={['/executions']}>
        <Routes>
          <Route path="/executions" element={<Executions />} />
        </Routes>
      </MemoryRouter>
    )

    expect(await screen.findByText('Alacaklı Temlik')).toBeInTheDocument()
    expect(screen.getByText('Alacaklı Derdest')).toBeInTheDocument()

    const statusFilterTrigger = screen.getByText('Tüm Durumlar').closest('button') as HTMLElement
    fireEvent.click(statusFilterTrigger)

    const temlikOption = await screen.findByRole('option', { name: 'Temlik' })
    expect(temlikOption).toBeInTheDocument()
    fireEvent.click(temlikOption)

    await waitFor(() => {
      expect(screen.getByText('Alacaklı Temlik')).toBeInTheDocument()
      expect(screen.queryByText('Alacaklı Derdest')).not.toBeInTheDocument()
    })
  })
})
