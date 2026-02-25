import { createFileRoute } from '@tanstack/react-router'
import { createServerFn } from '@tanstack/react-start'
import { AlertCircle, CheckCircle2, LoaderCircle } from 'lucide-react'
import { useState } from 'react'
import type { FormEvent } from 'react'

import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Separator } from '@/components/ui/separator'

const DEFAULT_FAUCET_AMOUNT = '20000'

const getFaucetConfig = createServerFn({ method: 'GET' }).handler(() => {
  const faucetAmount = getConfiguredFaucetAmount()

  return {
    faucetAmount,
  }
})

const claimFaucet = createServerFn({ method: 'POST' })
  .inputValidator((input: { address: string }) => input)
  .handler(async ({ data }) => {
    const walletAddress = data.address.trim()
    const faucetAmount = getConfiguredFaucetAmount()

    if (!isValidEvmAddress(walletAddress)) {
      throw new Error(
        'Alamat wallet tidak valid. Gunakan format 0x + 40 karakter hex.',
      )
    }

    const privateKeyValue =
      process.env.FAUCET_PRIVATE_KEY ?? process.env.PRIVATE_KEY
    const rpcUrl = process.env.FAUCET_RPC_URL ?? process.env.NEXT_PUBLIC_RPC_URL

    if (!privateKeyValue) {
      throw new Error('FAUCET_PRIVATE_KEY belum di-set di file .env')
    }

    if (!rpcUrl) {
      throw new Error('FAUCET_RPC_URL belum di-set di file .env')
    }

    const formattedPrivateKey = privateKeyValue.startsWith('0x')
      ? privateKeyValue
      : `0x${privateKeyValue}`

    if (!/^0x[a-fA-F0-9]{64}$/.test(formattedPrivateKey)) {
      throw new Error('Format FAUCET_PRIVATE_KEY tidak valid')
    }

    const {
      createPublicClient,
      createWalletClient,
      defineChain,
      formatEther,
      http,
      parseEther,
    } = await import('viem')
    const { privateKeyToAccount } = await import('viem/accounts')

    const publicClient = createPublicClient({
      transport: http(rpcUrl),
    })

    const chainId = await publicClient.getChainId()
    const chain = defineChain({
      id: chainId,
      name: 'LGM Network',
      nativeCurrency: {
        name: 'LGM',
        symbol: 'LGM',
        decimals: 18,
      },
      rpcUrls: {
        default: {
          http: [rpcUrl],
        },
      },
    })

    const account = privateKeyToAccount(formattedPrivateKey as `0x${string}`)
    const dripAmount = parseEther(faucetAmount)
    const balance = await publicClient.getBalance({
      address: account.address,
    })

    if (balance < dripAmount) {
      throw new Error(
        `Saldo faucet tidak cukup. Saldo saat ini ${formatEther(balance)} LGM.`,
      )
    }

    const walletClient = createWalletClient({
      account,
      chain,
      transport: http(rpcUrl),
    })

    const txHash = await walletClient.sendTransaction({
      to: walletAddress as `0x${string}`,
      value: dripAmount,
    })

    return {
      amount: faucetAmount,
      txHash,
      chainId,
    }
  })

type FaucetStatus =
  | { type: 'idle' }
  | { type: 'submitting' }
  | { type: 'success'; amount: string; chainId: number; txHash: string }
  | { type: 'error'; message: string }

export const Route = createFileRoute('/')({
  loader: async () => getFaucetConfig(),
  component: App,
})

function App() {
  const { faucetAmount } = Route.useLoaderData()
  const [address, setAddress] = useState('')
  const [status, setStatus] = useState<FaucetStatus>({ type: 'idle' })
  const formattedFaucetAmount = formatAmount(faucetAmount)

  const isSubmitting = status.type === 'submitting'

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()

    const walletAddress = address.trim()

    if (!isValidEvmAddress(walletAddress)) {
      setStatus({
        type: 'error',
        message:
          'Alamat wallet tidak valid. Gunakan format 0x + 40 karakter hex.',
      })
      return
    }

    setStatus({ type: 'submitting' })

    try {
      const response = await claimFaucet({
        data: {
          address: walletAddress,
        },
      })

      setStatus({
        type: 'success',
        amount: response.amount,
        chainId: response.chainId,
        txHash: response.txHash,
      })
    } catch (error) {
      setStatus({
        type: 'error',
        message: getErrorMessage(error),
      })
    }
  }

  return (
    <main className="faucet-shell flex items-center justify-center px-4 py-10 sm:px-6">
      <div
        aria-hidden
        className="faucet-grid pointer-events-none absolute inset-0 -z-30"
      />
      <div
        aria-hidden
        className="faucet-glow pointer-events-none absolute inset-0 -z-20"
      />
      <div
        aria-hidden
        className="faucet-ring pointer-events-none absolute -left-20 top-14 -z-10 hidden h-64 w-64 rounded-full border border-cyan-200/60 md:block"
      />
      <div
        aria-hidden
        className="faucet-ring-secondary pointer-events-none absolute -bottom-16 -right-16 -z-10 hidden h-72 w-72 rounded-full border border-sky-300/50 md:block"
      />

      <Card className="w-full max-w-md border-slate-200/80 bg-white/80 py-5 shadow-[0_24px_80px_-42px_rgba(15,23,42,0.75)] backdrop-blur-xl">
        <CardHeader className="gap-4 pb-1">
          <div className="flex items-center justify-between">
            <Badge
              variant="outline"
              className="rounded-full border-cyan-200 bg-white/70 px-3 py-1 text-[11px] uppercase tracking-[0.18em] text-cyan-700"
            >
              LGM Testnet
            </Badge>
            <span className="text-xs text-slate-500">RPC direct transfer</span>
          </div>
          <div className="space-y-1">
            <CardTitle className="text-[1.65rem] tracking-tight text-slate-900">
              Faucet Gateway
            </CardTitle>
            <CardDescription className="text-slate-600">
              {`Kirim ${formattedFaucetAmount} LGM langsung dari wallet faucet via RPC.`}
            </CardDescription>
          </div>
        </CardHeader>

        <CardContent className="space-y-5 pt-2">
          <section className="rounded-2xl border border-cyan-100 bg-cyan-50/70 p-4">
            <p className="text-[11px] uppercase tracking-[0.22em] text-cyan-700/80">
              Drip amount
            </p>
            <div className="mt-3 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <span className="faucet-token-orb" />
                <span className="font-pixel text-3xl leading-none text-slate-900">
                  {formattedFaucetAmount}
                </span>
              </div>
              <Badge
                variant="secondary"
                className="rounded-full bg-white/80 px-3 text-cyan-900"
              >
                LGM
              </Badge>
            </div>
          </section>

          <Separator className="bg-slate-200/70" />

          <form className="space-y-3" onSubmit={handleSubmit}>
            <label
              htmlFor="wallet-address"
              className="block text-sm font-medium text-slate-700"
            >
              Wallet address
            </label>
            <Input
              id="wallet-address"
              value={address}
              onChange={(event) => setAddress(event.target.value)}
              placeholder="0x1234...abcd"
              autoComplete="off"
              spellCheck={false}
              className="h-11 rounded-xl border-slate-200 bg-white/85 text-base text-slate-900 placeholder:text-slate-400 focus-visible:ring-cyan-200"
            />

            <Button
              type="submit"
              disabled={isSubmitting || address.trim().length === 0}
              className="h-11 w-full rounded-xl bg-slate-900 text-white hover:bg-slate-800"
            >
              {isSubmitting ? (
                <>
                  <LoaderCircle className="animate-spin" />
                  Sending from RPC...
                </>
              ) : (
                `Send ${formattedFaucetAmount} LGM`
              )}
            </Button>
          </form>

          <StatusMessage status={status} />

          <p className="text-center text-xs text-slate-500">
            Data transaksi diambil langsung dari RPC faucet.
          </p>
        </CardContent>
      </Card>
    </main>
  )
}

function StatusMessage({ status }: { status: FaucetStatus }) {
  if (status.type === 'idle' || status.type === 'submitting') {
    return null
  }

  if (status.type === 'error') {
    return (
      <div
        className="rounded-xl border border-rose-200 bg-rose-50/80 p-3 text-sm text-rose-700"
        role="alert"
      >
        <div className="flex items-start gap-2">
          <AlertCircle className="mt-0.5 size-4" />
          <span>{status.message}</span>
        </div>
      </div>
    )
  }

  return (
    <div
      className="rounded-xl border border-emerald-200 bg-emerald-50/80 p-3 text-sm text-emerald-700"
      role="status"
    >
      <div className="flex items-start gap-2">
        <CheckCircle2 className="mt-0.5 size-4" />
        <div className="space-y-1">
          <p>{`${formatAmount(status.amount)} LGM berhasil dikirim.`}</p>
          <p className="text-xs text-emerald-800/80">
            Chain ID {status.chainId}
          </p>
          <p className="font-pixel text-xs text-emerald-800/80">
            TX {shortenHash(status.txHash)}
          </p>
        </div>
      </div>
    </div>
  )
}

function isValidEvmAddress(address: string) {
  return /^0x[a-fA-F0-9]{40}$/.test(address)
}

function shortenHash(hash: string) {
  return `${hash.slice(0, 10)}...${hash.slice(-8)}`
}

function formatAmount(value: number | string) {
  const parsed = typeof value === 'number' ? value : Number(value)

  if (Number.isFinite(parsed)) {
    return new Intl.NumberFormat('en-US', {
      maximumFractionDigits: 8,
    }).format(parsed)
  }

  return String(value)
}

function getErrorMessage(error: unknown) {
  if (error instanceof Error && error.message.length > 0) {
    return error.message
  }

  return 'Gagal kirim faucet ke RPC. Coba lagi.'
}

function getConfiguredFaucetAmount() {
  const rawValue = process.env.FAUCET_AMOUNT?.trim()

  if (!rawValue) {
    return DEFAULT_FAUCET_AMOUNT
  }

  if (!/^\d+(\.\d{1,18})?$/.test(rawValue)) {
    throw new Error(
      'Format FAUCET_AMOUNT tidak valid. Gunakan angka, maksimal 18 desimal.',
    )
  }

  if (Number(rawValue) <= 0) {
    throw new Error('FAUCET_AMOUNT harus lebih besar dari 0.')
  }

  return rawValue
}
