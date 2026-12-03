<?php
/**
 * Mini cart shown in the cart drawer.
 *
 * Overrides woocommerce/cart/mini-cart.php. Keeps the classes WooCommerce's
 * scripts rely on (remove_from_cart_button) so removing items stays ajax.
 *
 * @package shopkart
 */

defined( 'ABSPATH' ) || exit;

do_action( 'woocommerce_before_mini_cart' );

if ( ! WC()->cart->is_empty() ) :
	?>
	<div class="drawer-body">
		<ul class="woocommerce-mini-cart cart_list product_list_widget">
			<?php
			do_action( 'woocommerce_before_mini_cart_contents' );
			foreach ( WC()->cart->get_cart() as $cart_item_key => $cart_item ) {
				$_product   = apply_filters( 'woocommerce_cart_item_product', $cart_item['data'], $cart_item, $cart_item_key );
				$product_id = apply_filters( 'woocommerce_cart_item_product_id', $cart_item['product_id'], $cart_item, $cart_item_key );
				if ( ! $_product || ! $_product->exists() || $cart_item['quantity'] <= 0 || ! apply_filters( 'woocommerce_widget_cart_item_visible', true, $cart_item, $cart_item_key ) ) {
					continue;
				}
				$name      = sk_fix( wp_strip_all_tags( apply_filters( 'woocommerce_cart_item_name', $_product->get_name(), $cart_item, $cart_item_key ) ) );
				$permalink = apply_filters( 'woocommerce_cart_item_permalink', $_product->is_visible() ? $_product->get_permalink( $cart_item ) : '', $cart_item, $cart_item_key );
				$img       = sk_primary_image( $_product );
				$brand     = sk_brand_name( $_product );
				$subtotal  = apply_filters( 'woocommerce_cart_item_subtotal', WC()->cart->get_product_subtotal( $_product, $cart_item['quantity'] ), $cart_item, $cart_item_key );
				?>
				<li class="mini woocommerce-mini-cart-item <?php echo esc_attr( apply_filters( 'woocommerce_mini_cart_item_class', 'mini_cart_item', $cart_item, $cart_item_key ) ); ?>">
					<span class="thumb"><?php echo sk_img_tag( $img, '', 'pimg', true ); // phpcs:ignore ?></span>
					<div>
						<h3><?php echo $permalink ? '<a href="' . esc_url( $permalink ) . '">' . esc_html( $name ) . '</a>' : esc_html( $name ); // phpcs:ignore ?></h3>
						<small><?php echo esc_html( $brand ); ?><?php echo $brand ? ' &middot; ' : ''; ?><?php echo wp_kses_post( sprintf( '%s &times; %s', $cart_item['quantity'], wc_price( wc_get_price_to_display( $_product ) ) ) ); ?></small>
						<?php echo wc_get_formatted_cart_item_data( $cart_item ); // phpcs:ignore ?>
					</div>
					<div class="mini-actions">
						<strong><?php echo wp_kses_post( $subtotal ); ?></strong>
						<?php
						echo apply_filters( // phpcs:ignore
							'woocommerce_cart_item_remove_link',
							sprintf(
								'<a role="button" href="%s" class="remove remove_from_cart_button rm" aria-label="%s" data-product_id="%s" data-cart_item_key="%s" data-product_sku="%s">%s</a>',
								esc_url( wc_get_cart_remove_url( $cart_item_key ) ),
								/* translators: %s is the product name */
								esc_attr( sprintf( __( 'Remove %s from cart', 'shopkart' ), $name ) ),
								esc_attr( $product_id ),
								esc_attr( $cart_item_key ),
								esc_attr( $_product->get_sku() ),
								esc_html__( 'Remove', 'shopkart' )
							),
							$cart_item_key
						);
						?>
					</div>
				</li>
				<?php
			}
			do_action( 'woocommerce_mini_cart_contents' );
			?>
		</ul>
	</div>
	<div class="drawer-foot">
		<div class="row-between" style="margin-bottom:14px"><span><?php esc_html_e( 'Subtotal', 'shopkart' ); ?></span><span class="total"><?php echo WC()->cart->get_cart_subtotal(); // phpcs:ignore ?></span></div>
		<?php do_action( 'woocommerce_widget_shopping_cart_before_buttons' ); ?>
		<a class="btn btn-ink btn-block" href="<?php echo esc_url( wc_get_checkout_url() ); ?>"><?php esc_html_e( 'Checkout', 'shopkart' ); ?> <?php echo sk_icon( 'arrow' ); // phpcs:ignore ?></a>
		<a class="btn btn-line btn-block" style="margin-top:10px" href="<?php echo esc_url( wc_get_cart_url() ); ?>"><?php esc_html_e( 'View cart', 'shopkart' ); ?></a>
	</div>
<?php else : ?>
	<div class="drawer-body">
		<div class="empty">
			<?php echo sk_icon( 'bag' ); // phpcs:ignore ?>
			<h3><?php esc_html_e( 'Your cart is empty', 'shopkart' ); ?></h3>
			<p><?php esc_html_e( 'Find something good and add it here.', 'shopkart' ); ?></p>
			<a class="btn btn-ink" href="<?php echo esc_url( wc_get_page_permalink( 'shop' ) ); ?>"><?php esc_html_e( 'Start shopping', 'shopkart' ); ?></a>
		</div>
	</div>
<?php endif; ?>

<?php do_action( 'woocommerce_after_mini_cart' ); ?>
