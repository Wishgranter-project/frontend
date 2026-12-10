import CustomElement from './CustomElement';
import ListOfItems from './Component/ListOfItems';

/**
 * The playlist and history.
 *
 * @class
 */
class QueueDisplay extends CustomElement
{
    /**
     * @inheritdoc
     */
    static elementName = 'queue-display';

    __construct(userId)
    {
        super.__construct();
        this.userId = userId;
    }

    /**
     * @inheritdoc
     */
    render()
    {
        this.classList.add(QueueDisplay.elementName);

        this.createAndAttach('div', {class: 'queue-display__drawer'}, 
            this.$refs.content = this.create('div', {class: 'queue-display__content'}, [
                this.$refs.history = ListOfItems.instantiate([], this.userId),
                this.create('hr'),
                this.subRenderQueue()
            ])
        );

        this.addEventListener('list-of-items:reordered', this.onEqueueReordered.bind(this));
    }

    /**
     * Renders the queue.
     *
     * @protected
     *
     * @returns {ListOfItems}
     * List of items element.
     */
    subRenderQueue()
    {
        this.$refs.queued = ListOfItems.instantiate([], this.userId);
        this.$refs.queued.setAttribute('reordable', true);
        this.$refs.queued.dropIsValid = function(dropEvt) {
            var draggingLocalElements = this.draggingElement;
            if (!draggingLocalElements) {
                return true;
            }

            // Don't move items in place of the front queue.
            var droppedOn = dropEvt.target.getAncestor('li');
            if (droppedOn.index() == 0) {
                return false;
            }

            // Don't move the front queue away.
            var selectedElements = this.getSelectedElements();
            var indexes = this.extractIndexes(selectedElements);
            if (indexes.includes(0)) {
                return false;
            }

            return true;
        }
        this.$refs.queued.addEventListener('context-menu:actions:invite-alter', this.onContextMenuInviteAlter.bind(this));
        this.$refs.queued.addEventListener('queue:intention:play-this-now', this.onQueueItemSelected.bind(this));
        
        return this.$refs.queued;
    }

    /**
     * Checks if the drawer is open.
     *
     * @public
     *
     * @returns {bool}
     * True if it is open.
     */
    get isOpen()
    {
        return this.classList.contains('is-open')
    }

    /**
     * Opens the drawer.
     *
     * @public
     */
    open()
    {
        this.classList.add('is-open');
    }

    /**
     * Closes the drawer.
     *
     * @public
     */
    close()
    {
        this.classList.remove('is-open');
    }

    /**
     * Toggles the drawer between closed and open.
     *
     * @public
     */
    toggle()
    {
        this.isOpen
            ? this.close()
            : this.open();
    }

    /**
     * Refreshes the contents of the drawer.
     *
     * @public
     *
     * @param {Queue} queue
     * Queue object.
     * @param {History} history
     * History object.
     */
    refresh(queue, history)
    {
        this.queue = queue;
        this.history = history;

        this.$refs.queued.setItems(history);
        this.$refs.history.setItems(history.slice().reverse());
    }

    /**
     * Reacts to being invited to alter an item's context menu.
     *
     * @protected
     *
     * @listens context-menu:actions:invite-alter
     * 
     * @param {Event} evt
     * Event
     */
    onContextMenuInviteAlter(evt)
    {
        var el = evt.target;
        var index = el.parentNode.index();

        evt.detail.actions.removeFromQueue = {
            title: 'De-queue',
            helpText: 'Remove from queue',
            icon: 'fa-minus',
            onClick: () =>
            {
                this.queue.removeIndex(index);
            }
        };

        if (index == 0) {
            // Deletes default action.
            delete evt.detail.actions.playNext;
            return;
        }

        // Overwrites default action.
        evt.detail.actions.playNext = {
            title: 'Play next',
            helpText: 'Play once current song is finished',
            icon: 'fa-minus',
            onClick: () =>
            {
                this.queue.move(index, 1);
            }
        };
    }

    /**
     * Event listener.
     *
     * @protected
     *
     * @listens list-of-items:reordered
     *
     * @param {Event} evt
     * Event
     */
    onEqueueReordered(evt)
    {
        var changes = evt.detail.changes;
        for (var change of changes) {
            this.queue.move(change.from, change.to);
        }
    }

    /**
     * Event listener.
     *
     * @protected
     *
     * @listens queue:intention:play-this-now
     *
     * @param {Event} evt
     * Event
     */
    onQueueItemSelected(evt)
    {
        var target = evt.target;
        var index = target.parentNode.index();

        if (index == 0) {
            // do nothing.
            evt.stopPropagation();
            return;
        }

        // Remove, code in the App.js will add it back at the begining of the queue.
        this.queue.removeIndex(index);
    }
}

QueueDisplay.register();

export default QueueDisplay;
