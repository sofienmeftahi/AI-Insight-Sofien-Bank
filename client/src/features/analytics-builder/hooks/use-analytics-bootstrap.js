import { useEffect } from 'react'

import { API_BASE_URL, REPORTS_STORAGE_KEY } from '../../../config/constants'

export function useAnalyticsBootstrap({
  setLoadingFields,
  setError,
  setAvailableDimensions,
  setAvailableMeasures,
  setTables,
  setOpenTables,
  setSavedReports,
}) {
  useEffect(() => {
    const loadFields = async () => {
      setLoadingFields(true)
      setError('')
      try {
        const response = await fetch(`${API_BASE_URL}/api/analytics/fields`)
        const payload = await response.json()
        if (!response.ok) {
          throw new Error(payload.detail ?? 'Failed to load fields')
        }
        const dimensions = payload.dimensions ?? []
        const measures = payload.measures ?? []
        setAvailableDimensions(dimensions)
        setAvailableMeasures(measures)
        const fallbackTablesMap = {}
        ;[...dimensions, ...measures].forEach((field) => {
          const tableName = field.table ?? 'dbo.fact_sales'
          if (!fallbackTablesMap[tableName]) {
            fallbackTablesMap[tableName] = { name: tableName, columns: [] }
          }
          if (!fallbackTablesMap[tableName].columns.some((col) => col.column === field.column)) {
            fallbackTablesMap[tableName].columns.push({ column: field.column, type: field.type ?? 'unknown' })
          }
        })
        const normalizedTables = (payload.tables && payload.tables.length)
          ? payload.tables
          : Object.values(fallbackTablesMap).sort((a, b) => a.name.localeCompare(b.name))
        setTables(normalizedTables)
        const defaultOpen = {}
        ;(normalizedTables ?? []).forEach((tableItem, idx) => {
          defaultOpen[tableItem.name] = idx < 3
        })
        setOpenTables(defaultOpen)
        if (!dimensions.length && !measures.length) {
          setError('No fields returned from semantic model. Check backend connectivity to Fabric.')
        }
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Unexpected error')
      } finally {
        setLoadingFields(false)
      }
    }
    loadFields()
  }, [setAvailableDimensions, setAvailableMeasures, setError, setLoadingFields, setOpenTables, setTables])

  useEffect(() => {
    const raw = localStorage.getItem(REPORTS_STORAGE_KEY)
    if (!raw) return
    try {
      const parsed = JSON.parse(raw)
      if (Array.isArray(parsed)) {
        setSavedReports(parsed)
      }
    } catch {
      // ignore corrupted local storage payload
    }
  }, [setSavedReports])
}
