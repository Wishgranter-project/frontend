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
     * @public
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
     * @public
     *
     * @param {Object} data
     * The context's data.
     *
     * @returns {null|ContextBase}
     * The instantiated context.
     */
    instantiate(data)
    {
        if (data == null) {
            return null;
        }

        const dependencies = {
            api: this.api
        };

        const classe = this.registry.get(data.id);
        if (!classe) {
            return null;
        }

        return classe.instantiate(data, dependencies);
    }
}

export default ContextFactory;
