<?php
/**
 * Template Name: Shop Kart Contact
 *
 * @package shopkart
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

get_header();
$status = isset( $_GET['sk'] ) ? sanitize_key( wp_unslash( $_GET['sk'] ) ) : ''; // phpcs:ignore WordPress.Security.NonceVerification
$msgs   = array(
	'sent'    => __( 'Thanks. Your message has been sent and we will reply by email.', 'shopkart' ),
	'invalid' => __( 'Please fill in your name, a valid email and a message.', 'shopkart' ),
	'wait'    => __( 'Please wait a moment before sending another message.', 'shopkart' ),
	'fail'    => __( 'We could not send your message. Please try again in a few minutes.', 'shopkart' ),
	'err'     => __( 'Something went wrong. Please reload the page and try again.', 'shopkart' ),
);
while ( have_posts() ) :
	the_post();
	sk_breadcrumbs( array( array( __( 'Home', 'shopkart' ), home_url( '/' ) ), array( get_the_title(), '' ) ) );
	?>
	<div class="wrap page-head"><h1 id="h1"><?php the_title(); ?></h1><p class="lede"><?php esc_html_e( 'Questions about an order or a product? Send us a message and we will reply by email.', 'shopkart' ); ?></p></div>
	<div class="wrap sec-tight"><div class="contact-grid">
		<div class="panel-card">
			<h2><?php esc_html_e( 'Send a message', 'shopkart' ); ?></h2>
			<?php if ( isset( $msgs[ $status ] ) ) : ?>
				<p class="<?php echo 'sent' === $status ? 'form-ok' : 'demo-note'; ?>" role="status"><?php echo esc_html( $msgs[ $status ] ); ?></p>
			<?php endif; ?>
			<form method="post" action="<?php echo esc_url( admin_url( 'admin-post.php' ) ); ?>">
				<input type="hidden" name="action" value="sk_contact">
				<?php wp_nonce_field( 'sk_contact', 'sk_nonce' ); ?>
				<p class="sr" aria-hidden="true"><label>Website <input type="text" name="website" tabindex="-1" autocomplete="off"></label></p>
				<div class="fgrid2">
					<div class="fld"><label for="c-name"><?php esc_html_e( 'Your name', 'shopkart' ); ?></label><input id="c-name" name="name" autocomplete="name" required maxlength="80"></div>
					<div class="fld"><label for="c-email"><?php esc_html_e( 'Email', 'shopkart' ); ?></label><input id="c-email" name="email" type="email" autocomplete="email" required></div>
					<div class="fld full"><label for="c-topic"><?php esc_html_e( 'Topic', 'shopkart' ); ?></label><select id="c-topic" name="topic"><option><?php esc_html_e( 'Order question', 'shopkart' ); ?></option><option><?php esc_html_e( 'Product question', 'shopkart' ); ?></option><option><?php esc_html_e( 'Returns', 'shopkart' ); ?></option><option><?php esc_html_e( 'Payments', 'shopkart' ); ?></option><option><?php esc_html_e( 'Something else', 'shopkart' ); ?></option></select></div>
					<div class="fld full"><label for="c-order"><?php esc_html_e( 'Order number (optional)', 'shopkart' ); ?></label><input id="c-order" name="order" maxlength="30"></div>
					<div class="fld full"><label for="c-msg"><?php esc_html_e( 'Message', 'shopkart' ); ?></label><textarea id="c-msg" name="message" required maxlength="1500"></textarea></div>
				</div>
				<button class="btn btn-ink" type="submit" style="margin-top:14px"><?php esc_html_e( 'Send message', 'shopkart' ); ?> <?php echo sk_icon( 'arrow' ); // phpcs:ignore ?></button>
			</form>
		</div>
		<div class="info-list">
			<div class="info-item"><?php echo sk_icon( 'mail' ); // phpcs:ignore ?><div><strong><?php esc_html_e( 'Email', 'shopkart' ); ?></strong><span><?php esc_html_e( 'We reply by email.', 'shopkart' ); ?></span></div></div>
			<?php $track = sk_page_link( 'track-order' ); if ( $track ) : ?><div class="info-item"><?php echo sk_icon( 'box' ); // phpcs:ignore ?><div><strong><?php esc_html_e( 'Order help', 'shopkart' ); ?></strong><span><?php esc_html_e( 'Have your order number ready.', 'shopkart' ); ?> <a href="<?php echo esc_url( $track ); ?>"><u><?php esc_html_e( 'Track your order', 'shopkart' ); ?></u></a></span></div></div><?php endif; ?>
		</div>
	</div></div>
	<?php
endwhile;
get_footer();
