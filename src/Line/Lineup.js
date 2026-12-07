/**
 * Represents a collection of songs to be played in sequence.
 */
class Lineup
{
    /**
     * Constructor.
     *
     * @param {Queue} queue
     * The actual list of musics.
     * @param {ContextBase} context
     * The context knows how to fetch more songs for the queue.
     */
    constructor(queue, context = null)
    {
        this.queue = queue;
        this.context = context;
        this.fetchingPromise = null;

        this.queue.updatedCallback = () =>
        {
            const options = {
                detail: this,
            };

            const event = new CustomEvent('queue:updated', options);
            window.document.dispatchEvent(event);

            console.log('queue updated');
        }
    }

    /**
     * Checks if the lineup is shuffled.
     *
     * @public
     *
     * @returns {bool}
     * True if it is shuffled.
     */
    isShuffled()
    {
        if (!this.context) {
            return false;
        }

        if (!this.context.queryParams) {
            return false;
        }

        return this.context.queryParams.get('shuffle') == '1';
    }

    /**
     * Unshuffles the lineup.
     *
     * @public
     */
    unshuffle()
    {
        if (!this.context) {
            return;
        }

        if (!this.context.queryParams) {
            return;
        }

        // set page 0 so it will begin from the first page.
        this.context.queryParams.set('page', 0);
        this.context.queryParams.delete('orderBy');
        this.context.queryParams.delete('shuffle');
    }

    /**
     * Shuffles the lineup.
     *
     * @public
     *
     * @param {bool} reset
     * If true, removes all but the first item of the queue.
     */
    shuffle(reset = false)
    {
        if (!this.context) {
            return;
        }

        if (!this.context.queryParams) {
            return;
        }

        var seed = this.generateRandomSeed();

        if (reset) {
            // Leaves the first item only.
            this.queue.splice(1);
        }

        // set page 0 so it will begin from the first page.
        this.context.queryParams.set('page', 0);
        this.context.queryParams.set('orderBy', `RAND(${seed})`);
        this.context.queryParams.set('shuffle', `1`);
    }   

    /**
     * Requests more items to be added to the queue.
     *
     * @public
     *
     * @returns {Promise}
     * To be resolved when the back-end responds.
     */
    async fetchMore()
    {
        console.log('Queue: Searching for more content')

        // Just fucking wait.
        if (this.fetchingPromise) {
            return this.fetchingPromise;
        }

        // No context, just return an empty array.
        if (!this.context) {
            return new Promise((success, fail) => 
            {
                success([]);
            });
        }

        return this.fetchingPromise = 
        this.context.fetchMore(this.queue).then((response) => 
        {
            this.fetchingPromise = null;

            if (response.data && response.data.length) {
                this.queue.enqueue(response.data);
            } else {
                console.log('Queue: nothig more to add to the queue');
            }

            return response;
        });
    }

    /**
     * Returns the next item in the lineup.
     *
     * Fetches it from the server if necessary.
     *
     * @public
     *
     * @returns {Promise}
     * To be resolved when the back-end responds.
     */
    async getNextInLine()
    {
        if (this.queue.length >= 2) {
            return new Promise((success, fail) =>
            {
                return success(this.queue[1]);
            });
        }

        return this.fetchMore().then( (response) => 
        {
            return this.queue[1] || null;
        });
    }

    /**
     * Generates a random seed.
     *
     * Well use it to order the lineup.
     *
     * @protected
     *
     * @returns {string}
     * A random seed.
     */
    generateRandomSeed()
    {
        // Generates an uuid, but it will serve for now.
        return "10000000-1000-4000-8000-100000000000".replace(/[018]/g, c =>
            (+c ^ crypto.getRandomValues(new Uint8Array(1))[0] & 15 >> +c / 4).toString(16)
        );
    } 
}

export default Lineup;
