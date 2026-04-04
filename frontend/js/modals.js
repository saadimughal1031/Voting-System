/**
 * SecureVote - Modal Management
 * Handles opening and closing of information modals.
 */

const Modals = {
    open(modalId) {
        const modal = document.getElementById(modalId);
        if (modal) {
            modal.classList.add('show');
            document.body.style.overflow = 'hidden'; // Prevent scrolling
        }
    },

    close(modalId) {
        const modal = document.getElementById(modalId);
        if (modal) {
            modal.classList.remove('show');
            document.body.style.overflow = ''; // Restore scrolling
        }
    },

    init() {
        // Close modal when clicking outside the inner content
        document.querySelectorAll('.secure-modal').forEach(modal => {
            modal.addEventListener('click', (e) => {
                if (e.target === modal) {
                    this.close(modal.id);
                }
            });
        });

        // Close on Escape key
        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape') {
                const openModal = document.querySelector('.secure-modal.show');
                if (openModal) {
                    this.close(openModal.id);
                }
            }
        });
    }
};

document.addEventListener('DOMContentLoaded', () => {
    Modals.init();
});
