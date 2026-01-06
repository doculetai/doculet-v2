/**
 * DI Container Tests
 *
 * Tests for the InversifyJS dependency injection container setup.
 * Note: These tests focus on TYPES symbols and basic container operations
 * without importing the full container which has server-only dependencies.
 */

import { describe, it, expect, beforeEach, afterEach } from 'vitest'
import { Container, ContainerModule } from 'inversify'
import 'reflect-metadata'
import { TYPES } from '../types'

describe('DI Container', () => {
  describe('Container Basics', () => {
    let container: Container

    beforeEach(() => {
      container = new Container()
    })

    afterEach(() => {
      container.unbindAll()
    })

    it('should create a new container', () => {
      expect(container).toBeInstanceOf(Container)
    })

    it('should bind and resolve constant values', () => {
      const testValue = { name: 'test' }
      container.bind('TestValue').toConstantValue(testValue)

      const resolved = container.get('TestValue')
      expect(resolved).toBe(testValue)
    })

    it('should bind and resolve factory values', () => {
      let counter = 0
      container.bind('Counter').toDynamicValue(() => ++counter).inTransientScope()

      expect(container.get('Counter')).toBe(1)
      expect(container.get('Counter')).toBe(2)
    })

    it('should resolve singleton values as same instance', () => {
      class SingletonService {
        id = Math.random()
      }

      container.bind(SingletonService).toSelf().inSingletonScope()

      const instance1 = container.get(SingletonService)
      const instance2 = container.get(SingletonService)

      expect(instance1).toBe(instance2)
      expect(instance1.id).toBe(instance2.id)
    })

    it('should resolve transient values as different instances', () => {
      class TransientService {
        id = Math.random()
      }

      container.bind(TransientService).toSelf().inTransientScope()

      const instance1 = container.get(TransientService)
      const instance2 = container.get(TransientService)

      expect(instance1).not.toBe(instance2)
      expect(instance1.id).not.toBe(instance2.id)
    })
  })

  describe('Container Modules', () => {
    let container: Container

    beforeEach(() => {
      container = new Container()
    })

    afterEach(() => {
      container.unbindAll()
    })

    it('should load container modules', () => {
      interface ITestService {
        name: string
      }

      // In InversifyJS 7.x, ContainerModule callback receives an options object
      const testModule = new ContainerModule((options) => {
        options.bind<ITestService>(Symbol.for('ITestService')).toConstantValue({
          name: 'test',
        })
      })

      container.loadSync(testModule)

      const service = container.get<ITestService>(Symbol.for('ITestService'))
      expect(service.name).toBe('test')
    })

    it('should load multiple modules', () => {
      interface IServiceA {
        value: number
      }
      interface IServiceB {
        value: string
      }

      // In InversifyJS 7.x, ContainerModule callback receives an options object
      const moduleA = new ContainerModule((options) => {
        options.bind<IServiceA>(Symbol.for('IServiceA')).toConstantValue({ value: 1 })
      })

      const moduleB = new ContainerModule((options) => {
        options.bind<IServiceB>(Symbol.for('IServiceB')).toConstantValue({ value: 'test' })
      })

      container.loadSync(moduleA)
      container.loadSync(moduleB)

      expect(container.get<IServiceA>(Symbol.for('IServiceA')).value).toBe(1)
      expect(container.get<IServiceB>(Symbol.for('IServiceB')).value).toBe('test')
    })
  })

  describe('Binding Checks', () => {
    let container: Container

    beforeEach(() => {
      container = new Container()
    })

    afterEach(() => {
      container.unbindAll()
    })

    it('should check if binding exists', () => {
      const testSymbol = Symbol.for('TestBinding')

      expect(container.isBound(testSymbol)).toBe(false)

      container.bind(testSymbol).toConstantValue({})

      expect(container.isBound(testSymbol)).toBe(true)
    })

    it('should throw when resolving unbound service', () => {
      const unbound = Symbol.for('UnboundService')

      expect(() => container.get(unbound)).toThrow()
    })
  })

  describe('Container Isolation', () => {
    it('should create isolated containers', () => {
      const container1 = new Container()
      const container2 = new Container()

      const testSymbol = Symbol.for('IsolatedService')
      container1.bind(testSymbol).toConstantValue({ container: 1 })
      container2.bind(testSymbol).toConstantValue({ container: 2 })

      expect(container1.get(testSymbol)).toEqual({ container: 1 })
      expect(container2.get(testSymbol)).toEqual({ container: 2 })

      container1.unbindAll()
      container2.unbindAll()
    })
  })
})

describe('TYPES exports', () => {
  it('should export ILogger type', () => {
    expect(TYPES.ILogger).toBeDefined()
    expect(typeof TYPES.ILogger).toBe('symbol')
  })

  it('should export IEventBus type', () => {
    expect(TYPES.IEventBus).toBeDefined()
    expect(typeof TYPES.IEventBus).toBe('symbol')
  })

  it('should export IConfig type', () => {
    expect(TYPES.IConfig).toBeDefined()
    expect(typeof TYPES.IConfig).toBe('symbol')
  })

  it('should export IDatabase type', () => {
    expect(TYPES.IDatabase).toBeDefined()
    expect(typeof TYPES.IDatabase).toBe('symbol')
  })

  it('should have unique symbols for each type', () => {
    const symbols = new Set<symbol>()

    for (const key of Object.keys(TYPES) as (keyof typeof TYPES)[]) {
      const symbol = TYPES[key]
      // Symbols are primitives, check with typeof instead of instanceof
      expect(typeof symbol).toBe('symbol')
      expect(symbols.has(symbol)).toBe(false) // Check uniqueness
      symbols.add(symbol)
    }
  })

  it('should have repository types', () => {
    expect(TYPES.IUserRepository).toBeDefined()
    expect(TYPES.IDocumentRepository).toBeDefined()
    expect(TYPES.IVerificationRepository).toBeDefined()
    expect(TYPES.IWalletRepository).toBeDefined()
    expect(TYPES.IPaymentRepository).toBeDefined()
  })

  it('should have service types', () => {
    expect(TYPES.IPaymentService).toBeDefined()
    expect(TYPES.IIdentityVerificationService).toBeDefined()
  })

  it('should have infrastructure types', () => {
    expect(TYPES.IEventBus).toBeDefined()
    expect(TYPES.ILogger).toBeDefined()
    expect(TYPES.IDatabase).toBeDefined()
    expect(TYPES.ICache).toBeDefined()
  })

  it('should have consistent Symbol.for identity', () => {
    // Verify that using Symbol.for() gives consistent identity
    const loggerSymbol = Symbol.for('ILogger')
    expect(TYPES.ILogger).toBe(loggerSymbol)

    const eventBusSymbol = Symbol.for('IEventBus')
    expect(TYPES.IEventBus).toBe(eventBusSymbol)
  })

  it('should have coordinator types', () => {
    expect(TYPES.IUserOnboardingCoordinator).toBeDefined()
    expect(TYPES.IPaymentCoordinator).toBeDefined()
    expect(TYPES.IVerificationCoordinator).toBeDefined()
    expect(TYPES.ISponsorshipCoordinator).toBeDefined()
  })
})
