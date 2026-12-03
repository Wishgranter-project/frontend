import Instantiator    from '../Helper/Instantiator';

class ContextFactory
{
    /**
     * Constructor.
     *
     * @param {Api} api
     * To interface with the back-end.
     * @param {Map} registry
     * Map of context classes.
     */
    constructor(api, registry = null)
    {
        this.api = api;
        this.registry = registry || new Map();
    }

    /**
     * Register a Context class.
     *
     * Keyed by its static id().
     *
     * @param {ContextBase} classe
     * The class to register.
     *
     * @returns {ContextFactory}
     * Itself.
     */
    register(classe)
    {
        this.registry.set(classe.id(), classe);
        return this;
    }

    /**
     * Instantiates a queue context.
     *
     * @param {Object} dependencies
     * The context's dependencies.
     *
     * @returns {null|ContextBase}
     * The instantiated context.
     */
    instantiate(dependencies)
    {
        if (dependencies == null) {
            return null;
        }

        dependencies.api = this.api;

        const classe = this.registry.get(dependencies.id);

        if (!classe) {
            return null;
        }

        var inst = new Instantiator(classe, dependencies);
        var context = inst.instantiate();
        return context;
    }
}

export default ContextFactory;
